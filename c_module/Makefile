CC = gcc
CFLAGS = -O2 -Wall -std=c99

all: fingerprint

fingerprint: fingerprint.c
	$(CC) $(CFLAGS) -DBUILD_TEST -o fingerprint fingerprint.c

clean:
	rm -f fingerprint
