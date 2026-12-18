# AI model integration handoff

Before implementing inference, obtain from the AI team:
1. Model framework and exact model artifact format.
2. Model loading/inference code and dependency versions.
3. Exact class names and class-index mapping.
4. Input dimensions, RGB/BGR handling, resizing/cropping rules.
5. Normalization/transforms used during training.
6. Request and response JSON contract, including confidence scores.
7. Handling for unsupported images and low-confidence predictions.

Do not assume a framework, file extension, image size, or class order. The API should clearly communicate uncertainty and must not present output as a medical diagnosis.
