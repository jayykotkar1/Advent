#!/bin/bash

# ============================================
# Transformer Specification System Setup Script
# ============================================

echo "🚀 Starting Transformer Specification System Setup..."
echo ""

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Check if we're in the right directory
if [ ! -f "README.md" ]; then
    echo -e "${RED}Error: Please run this script from the project root directory${NC}"
    exit 1
fi

echo -e "${YELLOW}Step 1: Installing Backend Dependencies...${NC}"
cd server
if [ ! -f "package.json" ]; then
    echo -e "${RED}Error: server/package.json not found${NC}"
    exit 1
fi
npm install
if [ $? -eq 0 ]; then
    echo -e "${GREEN}✓ Backend dependencies installed${NC}"
else
    echo -e "${RED}✗ Failed to install backend dependencies${NC}"
    exit 1
fi
cd ..

echo ""
echo -e "${YELLOW}Step 2: Installing Frontend Dependencies...${NC}"
cd client
if [ ! -f "package.json" ]; then
    echo -e "${RED}Error: client/package.json not found${NC}"
    exit 1
fi
npm install
if [ $? -eq 0 ]; then
    echo -e "${GREEN}✓ Frontend dependencies installed${NC}"
else
    echo -e "${RED}✗ Failed to install frontend dependencies${NC}"
    exit 1
fi
cd ..

echo ""
echo -e "${YELLOW}Step 3: Checking Environment Files...${NC}"

# Check backend .env
if [ ! -f "server/.env" ]; then
    echo -e "${YELLOW}⚠ server/.env not found${NC}"
    echo "Creating from example..."
    if [ -f "server/.env.example" ]; then
        cp server/.env.example server/.env
        echo -e "${GREEN}✓ Created server/.env - Please configure it!${NC}"
        echo -e "${YELLOW}  Edit server/.env and set:${NC}"
        echo "  - DB_PASSWORD"
        echo "  - JWT_SECRET"
    else
        echo -e "${RED}✗ server/.env.example not found${NC}"
    fi
else
    echo -e "${GREEN}✓ server/.env exists${NC}"
fi

# Check frontend .env
if [ ! -f "client/.env" ]; then
    echo -e "${YELLOW}⚠ client/.env not found${NC}"
    echo "Creating from example..."
    if [ -f "client/.env.example" ]; then
        cp client/.env.example client/.env
        echo -e "${GREEN}✓ Created client/.env${NC}"
    else
        echo -e "${YELLOW}Creating default client/.env${NC}"
        echo "VITE_API_URL=http://localhost:5000/api" > client/.env
        echo -e "${GREEN}✓ Created client/.env with default values${NC}"
    fi
else
    echo -e "${GREEN}✓ client/.env exists${NC}"
fi

echo ""
echo -e "${YELLOW}Step 4: Database Setup${NC}"
echo "Please ensure MySQL is running and execute:"
echo ""
echo "  mysql -u root -p transformer_db < database/schema.sql"
echo "  mysql -u root -p transformer_db < database/schema_update_transformer_types.sql"
echo ""
read -p "Have you set up the database? (y/n) " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    echo -e "${GREEN}✓ Database setup confirmed${NC}"
else
    echo -e "${YELLOW}⚠ Please set up the database before running the application${NC}"
fi

echo ""
echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}✓ Setup Complete!${NC}"
echo -e "${GREEN}========================================${NC}"
echo ""
echo "Next steps:"
echo ""
echo "1. Configure environment variables:"
echo "   - Edit server/.env (set DB_PASSWORD, JWT_SECRET)"
echo "   - Review client/.env"
echo ""
echo "2. Set up database:"
echo "   mysql -u root -p transformer_db < database/schema.sql"
echo "   mysql -u root -p transformer_db < database/schema_update_transformer_types.sql"
echo ""
echo "3. Start the application:"
echo ""
echo "   Terminal 1 (Backend):"
echo "   cd server && npm run dev"
echo ""
echo "   Terminal 2 (Frontend):"
echo "   cd client && npm run dev"
echo ""
echo "4. Open browser:"
echo "   http://localhost:5173"
echo ""
echo "📚 Documentation:"
echo "   - IMPLEMENTATION_SUMMARY.md - Technical details"
echo "   - QUICK_START_GUIDE.md - User guide"
echo "   - API_DOCUMENTATION.md - API reference"
echo "   - DEPLOYMENT_GUIDE.md - Deployment instructions"
echo ""
echo -e "${GREEN}Happy coding! 🚀${NC}"
