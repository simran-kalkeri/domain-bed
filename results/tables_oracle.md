### VLCS (test-domain accuracy %, model selection: test-domain validation set (oracle))

| Algorithm | C | L | S | V | Avg | Seeds |
|---|---:|---:|---:|---:|---:|---:|
| ERM | 95.3 ± 0.5 | 60.4 ± 2.3 | 67.0 ± 4.0 | 69.9 ± 3.1 | 73.1 ± 0.4 | 3 |
| SAM | 95.7 ± 1.0 | 62.0 ± 1.9 | 69.3 ± 1.4 | 72.1 ± 0.9 | 74.8 ± 0.3 | 3 |
| CORAL | 93.8 ± 3.9 | 59.8 ± 1.1 | 68.9 ± 2.5 | 69.5 ± 0.6 | 73.0 ± 1.6 | 3 |
| DC-SAM | 95.6 ± 2.0 | 59.4 ± 1.3 | 70.7 ± 1.3 | 70.2 ± 0.8 | 74.0 ± 0.7 | 3 |

### PACS (test-domain accuracy %, model selection: test-domain validation set (oracle))

| Algorithm | A | C | P | S | Avg | Seeds |
|---|---:|---:|---:|---:|---:|---:|
| ERM | 80.3 ± 1.4 | 75.2 ± 2.7 | 94.7 ± 0.6 | 76.0 ± 3.4 | 81.5 ± 0.8 | 3 |
| SAM | 80.3 ± 2.3 | 76.8 ± 1.4 | 94.1 ± 1.1 | 77.6 ± 1.6 | 82.2 ± 0.5 | 3 |
| CORAL | 79.4 ± 1.6 | 75.1 ± 0.1 | 92.0 ± 1.7 | 75.5 ± 2.0 | 80.5 ± 0.8 | 3 |
| DC-SAM | 78.4 ± 1.3 | 73.8 ± 1.2 | 91.4 ± 2.0 | 82.1 ± 1.9 | 81.5 ± 1.3 | 3 |

### Ablation (average over test domains)

| Algorithm | Loss | Update | VLCS | PACS | Seconds / step |
|---|---|---|---:|---:|---:|
| ERM | CE | Adam | 73.1 ± 0.4 | 81.5 ± 0.8 | 0.14 |
| SAM | CE | SAM (Adam) | 74.8 ± 0.3 | 82.2 ± 0.5 | 0.23 |
| CORAL | CE + CORAL | Adam | 73.0 ± 1.6 | 80.5 ± 0.8 | 0.13 |
| DC-SAM | CE + CORAL | SAM (Adam) | 74.0 ± 0.7 | 81.5 ± 1.3 | 0.22 |
