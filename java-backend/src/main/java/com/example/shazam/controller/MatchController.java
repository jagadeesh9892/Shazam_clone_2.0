package com.example.shazam.controller;

import com.example.shazam.service.FingerprintService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class MatchController {

    @Autowired
    private FingerprintService service;

    @GetMapping("/stats")
    public ResponseEntity<Map<String, Object>> stats() {
        return ResponseEntity.ok(service.getStats());
    }

    @PostMapping("/match")
    public ResponseEntity<List<Map<String, Object>>> match(@RequestBody List<Map<String, Object>> fingerprints) {
        // fingerprints: array of {hash: string, time: int}
        List<Map<String, Object>> results = service.match(fingerprints, 5);
        return ResponseEntity.ok(results);
    }
}
