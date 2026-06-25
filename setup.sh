#!/bin/bash
echo "🎧 Urban Noise Mapper - Setup Script"
echo "======================================"

# Check prerequisites
command -v node >/dev/null 2>&1 || { echo "❌ Node.js required. Install from https://nodejs.org"; exit 1; }
command -v python3 >/dev/null 2>&1 || { echo "❌ Python 3 required"; exit 1; }
command -v docker >/dev/null 2>&1 || { echo "⚠️  Docker not found - you'll need to run MongoDB and Redis manually"; }

echo "✅ Prerequisites checked"

# Copy env
if [ ! -f .env ]; then
  cp .env.example .env
  echo "📝 Created .env file - update with your API keys"
fi

# Install frontend
echo ""
echo "📦 Installing frontend dependencies..."
cd frontend && npm install && cd ..

# Install backend
echo ""
echo "📦 Installing backend dependencies..."
cd backend && npm install && cd ..

# Setup ML environment
echo ""
echo "🧠 Setting up ML environment..."
cd ml-model
python3 -m venv venv --clear
source venv/bin/activate 2>/dev/null || . venv/bin/activate
pip install -r requirements.txt --quiet
deactivate 2>/dev/null
cd ..

# Start Docker services (if available)
if command -v docker >/dev/null 2>&1; then
  echo ""
  echo "🐳 Starting database services..."
  docker-compose up -d mongodb redis
  sleep 3

  # Seed database
  echo "🌱 Seeding database..."
  cd backend && node src/scripts/seed.js && cd ..
fi

echo ""
echo "======================================"
echo "✅ Setup complete!"
echo ""
echo "To start development:"
echo "  Frontend:  cd frontend && npm start"
echo "  Backend:   cd backend && npm run dev"
echo "  ML API:    cd ml-model && source venv/bin/activate && python inference/flask_api.py"
echo ""
echo "Or use Docker (all services):"
echo "  docker-compose up --build"
echo ""
echo "App: http://localhost:3000"
echo "API: http://localhost:5000"
echo "ML:  http://localhost:8000"
echo "======================================"
