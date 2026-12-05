# StockSenseAI ML Service

Python machine learning service for StockSenseAI.

## Setup

### Dependencies

Install Python dependencies:

```bash
pip install -r requirements.txt
```

### Development

Run the FastAPI server:

```bash
uvicorn main:app --reload
```

## Linting and Formatting

### Ruff

Install ruff:

```bash
pip install ruff
```

Run linter:

```bash
python -m ruff check .
```

Format code:

```bash
python -m ruff format .
```

Configuration is in `pyproject.toml`.
