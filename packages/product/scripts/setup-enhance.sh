#!/bin/sh
# One-time: a virtualenv with DeepFilterNet 3 for `npm run take -- … --enhance`.
# DeepFilterNet 0.5.6 needs torchaudio 2.1 (newer ones removed torchaudio.backend), hence the pins.
set -e
cd "$(dirname "$0")/.."
uv venv --python 3.11 .venv-dfn
uv pip install --python .venv-dfn/bin/python deepfilternet soundfile "torch==2.1.2" "torchaudio==2.1.2" "numpy<2"
.venv-dfn/bin/python -c "import df; print('DeepFilterNet', df.__version__, 'ready')"
