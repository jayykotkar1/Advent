#!/bin/bash

# ============================================
# Transformer Specification System - STARTUP SCRIPT
# ============================================

echo "🚀 Starting Transformer Specification System..."
echo ""

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Project root
PROJECT_ROOT="/Users/omkarbhaskarshinde/VSCODE/Advent"

echo -e "${BLUE}========================================${NC}"
echo -e "${BLUE}   TRANSFORMER SPECIFICATION SYSTEM${NC}"
echo -e "${BLUE}========================================${NC}"
echo ""

# Step 1: Check if MySQL is running
echo -e "${YELLOW}Step 1: Checking MySQL...${NC}"
if mysql -u root -e "SELECT 1" > /dev/null 2>&1; then
    echo -e "${GREEN}✓ MySQL is running${NC}"
else
    echo -e "${RED}✗ MySQL is not accessible${NC}"
    echo "Please start MySQL and ensure you can connect:"
    echo "  mysql -u root -p"
    exit 1
fi

# Step 2: Check if database exists
echo ""
echo -e "${YELLOW}Step 2: Checking database...${NC}"
DB_EXISTS=$(mysql -u root -e "SHOW DATABASES LIKE 'transformer_db';" | grep transformer_db)
if [ -n "$DB_EXISTS" ]; then
    echo -e "${GREEN}✓ Database 'transformer_db' exists${NC}"
else
    echo -e "${RED}✗ Database 'transformer_db' not found${NC}"
    echo "Please create the database first:"
    echo "  mysql -u root -p < database/schema.sql"
    exit 1
fi

# Step 3: Ask about schema update
echo ""
echo -e "${YELLOW}Step 3: Database Schema Update${NC}"
echo "Have you applied the new schema update (transformer types)?"
read -p "Apply schema update now? (y/n) " -n 1 -r
echo
if [[ $REPLY =~ ^[Yy]$ ]]; then
    echo "Applying schema update..."
    mysql -u root -p transformer_db < "$PROJECT_ROOT/database/schema_update_transformer_types.sql"
    if [ $? -eq 0 ]; then
        echo -e "${GREEN}✓ Schema update applied successfully${NC}"
    else
        echo -e "${RED}✗ Schema update failed${NC}"
        exit 1
    fi
else
    echo -e "${YELLOW}⚠ Skipping schema update${NC}"
fi

# Step 4: Start Backend
echo ""
echo -e "${YELLOW}Step 4: Starting Backend Server...${NC}"
cd "$PROJECT_ROOT/server"
echo "Opening new terminal for backend..."

# For macOS, open a new terminal tab
osascript <<END
tell application "Terminal"
    activate
    tell application "System Events" to keystroke "t" using {command down}
    delay 0.5
    do script "cd \"$PROJECT_ROOT/server\" && echo '🔧 Starting Backend Server...' && npm run dev" in front window
end tell
END

echo -e "${GREEN}✓ Backend server starting in new terminal tab${NC}"
echo "  URL: http://localhost:5000"

# Step 5: Start Frontend
echo ""
echo -e "${YELLOW}Step 5: Starting Frontend Development Server...${NC}"
sleep 2

# Open another terminal tab for frontend
osascript <<END
tell application "Terminal"
    activate
    tell application "System Events" to keystroke "t" using {command down}
    delay 0.5
    do script "cd \"$PROJECT_ROOT/client\" && echo '⚡ Starting Frontend Server...' && npm run dev" in front window
end tell
END

echo -e "${GREEN}✓ Frontend server starting in new terminal tab${NC}"
echo "  URL: http://localhost:5173"

# Step 6: Open Browser
echo ""
echo -e "${YELLOW}Step 6: Opening browser...${NC}"
sleep 3
open "http://localhost:5173"
echo -e "${GREEN}✓ Browser opened${NC}"

echo ""
echo -e "${GREEN}========================================${NC}"
echo -e "${GREEN}✓ Application Started Successfully!${NC}"
echo -e "${GREEN}========================================${NC}"
echo ""
echo "📊 Access Points:"
echo "  Frontend: http://localhost:5173"
echo "  Backend:  http://localhost:5000"
echo ""
echo "📚 Documentation:"
echo "  - START_HERE.md"
echo "  - QUICK_START_GUIDE.md"
echo "  - API_DOCUMENTATION.md"
echo ""
echo "🔧 Backend Terminal: Check tab 2"
echo "⚡ Frontend Terminal: Check tab 3"
echo ""
echo -e "${BLUE}Happy coding! 🚀${NC}"
