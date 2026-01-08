#include <stdint.h>
#include <stdio.h>

// Simple packing and 64-bit hash for (f1,f2,dt). Demonstration only.
uint64_t pack_and_hash(int f1, int f2, int dt) {
    uint64_t key = ((uint64_t)(f1 & 0xFFFF) << 48) | ((uint64_t)(f2 & 0xFFFF) << 32) | ((uint64_t)(dt & 0xFFFFFFFF));
    // FNV-1a 64-bit
    uint64_t hash = 14695981039346656037ULL;
    for (int i = 0; i < 8; ++i) {
        unsigned char octet = (key >> (i*8)) & 0xFF;
        hash ^= octet;
        hash *= 1099511628211ULL;
    }
    return hash;
}

#ifdef BUILD_TEST
int main() {
    uint64_t h = pack_and_hash(440,880,5);
    printf("hash=%llu\n", (unsigned long long)h);
    return 0;
}
#endif
