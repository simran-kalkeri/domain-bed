### VLCS (test-domain accuracy %, model selection: training-domain validation set)

| Algorithm | C | L | S | V | Avg | Seeds |
|---|---:|---:|---:|---:|---:|---:|
| ERM | 96.7 ± 1.2 | 62.8 ± 0.5 | 68.0 ± 0.5 | 71.3 ± 1.2 | 74.7 ± 0.6 | 3 |
| SAM | 97.9 ± 0.1 | 64.1 ± 1.3 | 68.8 ± 1.3 | 74.0 ± 2.2 | 76.2 ± 0.8 | 3 |
| CORAL | 93.8 ± 1.9 | 59.7 ± 1.2 | 70.6 ± 0.8 | 70.9 ± 1.6 | 73.8 ± 0.1 | 3 |
| DC-SAM | 96.3 ± 2.6 | 62.0 ± 2.5 | 71.1 ± 0.9 | 72.6 ± 1.3 | 75.5 ± 0.7 | 3 |

### PACS (test-domain accuracy %, model selection: training-domain validation set)

| Algorithm | A | C | P | S | Avg | Seeds |
|---|---:|---:|---:|---:|---:|---:|
| ERM | 79.1 ± 1.4 | 75.9 ± 3.2 | 94.9 ± 0.3 | 70.1 ± 3.8 | 80.0 ± 1.7 | 3 |
| SAM | 79.4 ± 1.5 | 76.7 ± 1.4 | 94.0 ± 0.8 | 77.7 ± 1.4 | 82.0 ± 0.6 | 3 |
| CORAL | 78.7 ± 0.7 | 73.5 ± 2.0 | 92.0 ± 1.5 | 76.4 ± 2.9 | 80.1 ± 0.6 | 3 |
| DC-SAM | 79.3 ± 0.9 | 73.9 ± 2.4 | 92.2 ± 1.6 | 79.3 ± 2.5 | 81.2 ± 0.5 | 3 |

### Ablation (average over test domains)

| Algorithm | Loss | Update | VLCS | PACS | Seconds / step |
|---|---|---|---:|---:|---:|
| ERM | CE | Adam | 74.7 ± 0.6 | 80.0 ± 1.7 | 0.14 |
| SAM | CE | SAM (Adam) | 76.2 ± 0.8 | 82.0 ± 0.6 | 0.23 |
| CORAL | CE + CORAL | Adam | 73.8 ± 0.1 | 80.1 ± 0.6 | 0.13 |
| DC-SAM | CE + CORAL | SAM (Adam) | 75.5 ± 0.7 | 81.2 ± 0.5 | 0.22 |
