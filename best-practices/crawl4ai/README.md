# Crawl4AI - Art Collection Crawler

Beautiful art collection crawler that collects paintings from museums and galleries worldwide.

## 🎨 Features

- Collect artwork images from major museums
- Automatic deduplication
- SQLite database storage
- FastAPI web interface with gallery view
- Ready for Railway.app deployment
- Complete Crawl4AI SDK reference and examples

## 📁 Project Structure

```
crawl4ai/
├── art-crawler/          # Main art collection crawler
│   ├── app.py           # FastAPI web server
│   ├── main.py          # CLI entry point
│   ├── database.py      # SQLite database
│   ├── crawlers/        # Crawler implementations
│   ├── templates/       # Web UI templates
│   ├── Dockerfile       # Docker configuration
│   └── README.md        # Detailed documentation
│
├── references/          # Complete SDK documentation
│   └── complete-sdk-reference.md
│
├── scripts/             # Example scripts
│   ├── basic_crawler.py
│   ├── batch_crawler.py
│   └── extraction_pipeline.py
│
├── tests/               # Test suite
│   └── test_*.py
│
├── SKILL.md            # Crawl4AI skill documentation
└── README.md           # This file
```

## 🚀 Quick Start

### Art Crawler

```bash
cd art-crawler

# Install dependencies
pip install -r requirements.txt

# Initialize database
python main.py init

# Start web server
python main.py serve

# Run crawler
python main.py crawl
```

Visit http://localhost:8080 to see your art collection!

### Deploy to Railway

See [art-crawler/DEPLOY.md](art-crawler/DEPLOY.md) for deployment instructions.

## 📚 Documentation

- **[art-crawler/README.md](art-crawler/README.md)** - Art crawler documentation
- **[art-crawler/DEPLOY.md](art-crawler/DEPLOY.md)** - Deployment guide
- **[SKILL.md](SKILL.md)** - Complete Crawl4AI skill reference
- **[references/complete-sdk-reference.md](references/complete-sdk-reference.md)** - Full SDK documentation

## 🛠️ Technology Stack

- **Crawl4AI** - Web crawling framework
- **FastAPI** - Web framework
- **SQLite** - Database
- **Jinja2** - Template engine
- **Railway.app** - Deployment platform

## 📝 License

MIT
