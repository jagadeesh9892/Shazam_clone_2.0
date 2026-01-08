package com.example.shazam.service;

import org.springframework.stereotype.Service;

import java.util.*;
import java.util.concurrent.ConcurrentHashMap;
import java.util.stream.Collectors;

@Service
public class FingerprintService {
    // In-memory index: hash -> list of (songId, time)
    private final Map<String, List<long[]>> index = new ConcurrentHashMap<>();
    private final Map<Long, String[]> songs = new ConcurrentHashMap<>();

    public FingerprintService() {
        // seed with tiny synthetic "songs" for demo
        songs.put(1L, new String[]{"Song A (440+880Hz)", "Synthetic Demo"});
        songs.put(2L, new String[]{"Song B (330+660Hz)", "Synthetic Demo"});
        
        // Pre-populate index with synthetic fingerprints matching TS client generation
        // TS client generates hashes like: "50|51|1", "51|52|1", etc. 
        // (freq1|freq2|dt based on zero-crossing-rate estimation)
        for (int t = 0; t < 300; t++) {
            for (int j = 1; j <= 5 && t + j < 300; j++) {
                // Match the TS client's frequency estimation (0-1023 range)
                int f1 = 50 + (t % 200);
                int f2 = 50 + ((t + j) % 200);
                String hash = f1 + "|" + f2 + "|" + j;
                add(hash, 1L, t);
            }
        }
        // In production you'd load a persistent index from DB or key-value store
    }

    // Add fingerprint (used by offline ingestion/import)
    public void add(String hash, long songId, long time) {
        index.computeIfAbsent(hash, k -> Collections.synchronizedList(new ArrayList<>())).add(new long[]{songId, time});
    }

    // Get stats for debugging
    public Map<String, Object> getStats() {
        Map<String, Object> stats = new HashMap<>();
        stats.put("totalHashes", index.size());
        stats.put("totalFingerprints", index.values().stream().mapToLong(List::size).sum());
        stats.put("songs", songs.size());
        return stats;
    }

    // Match incoming query fingerprints
    public List<Map<String, Object>> match(List<Map<String, Object>> queryFingerprints, int topK) {
        Map<Long, Map<Long, Integer>> votes = new HashMap<>(); // songId -> offset -> count
        int total = queryFingerprints.size();
        for (Map<String, Object> q : queryFingerprints) {
            String h = (String) q.get("hash");
            Number tnum = (Number) q.get("time");
            long qtime = tnum == null ? 0L : tnum.longValue();
            List<long[]> matches = index.getOrDefault(h, Collections.emptyList());
            for (long[] m : matches) {
                long songId = m[0];
                long stime = m[1];
                long offset = stime - qtime;
                votes.computeIfAbsent(songId, k -> new HashMap<>())
                        .merge(offset, 1, Integer::sum);
            }
        }
        // aggregate best vote per song
        List<Map<String, Object>> results = votes.entrySet().stream().map(e -> {
            long songId = e.getKey();
            Map<Long, Integer> offsetCounts = e.getValue();
            Map.Entry<Long, Integer> best = offsetCounts.entrySet().stream()
                    .max(Map.Entry.comparingByValue()).orElse(Map.entry(0L, 0));
            double confidence = (double) best.getValue() / Math.max(1, total);
            Map<String, Object> out = new HashMap<>();
            out.put("songId", songId);
            out.put("title", songs.getOrDefault(songId, new String[]{"?","?"})[0]);
            out.put("artist", songs.getOrDefault(songId, new String[]{"?","?"})[1]);
            out.put("bestOffset", best.getKey());
            out.put("votes", best.getValue());
            out.put("confidence", confidence);
            return out;
        }).sorted((a,b) -> Double.compare((Double)b.get("confidence"),(Double)a.get("confidence")))
                .limit(topK).collect(Collectors.toList());
        return results;
    }
}
