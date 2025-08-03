# Copilot Auditor

A full-stack web testing platform with automated browser testing using Playwright, built with React and Node.js.

## Features

- **Automated Web Testing** - Comprehensive website testing with Playwright
- **Real-time Status Tracking** - Monitor test progress in real-time
- **Multiple Test Types** - Full scan, performance, accessibility, and quick checks
- **Action Runner** - Execute custom browser actions (click, type, scroll, etc.)
- **PDF Report Generation** - Download detailed test reports
- **Interactive Dashboard** - View test statistics and recent activity
- **RESTful API** - Complete API for test management

## Architecture

### Backend
- Node.js/Express server
- Playwright for browser automation  
- SQLite database for test results
- RESTful API endpoints

### Frontend
- React application with TypeScript
- Material-UI components
- Real-time status updates
- Responsive design

## API Endpoints

- `POST /api/tests/start-test` - Start test sessions
- `GET /api/tests/test-status/:id` - Get test progress
- `GET /api/reports/test-report/:id` - Download reports
- `POST /api/actions/execute-action` - Perform UI actions
- `POST /api/actions/batch-execute` - Execute multiple actions

## Local Development

### Prerequisites
- Node.js 18+ 
- npm 8+

### Installation

1. Clone the repository:
   ```bash
   git clone <your-repo-url>
   cd copilot-auditor
   ```

2. Install dependencies:
   ```bash
   npm run install:all
   ```

3. Install Playwright browsers:
   ```bash
   cd backend && npx playwright install
   ```

4. Start development servers:
   ```bash
   npm run dev
   ```

   This starts:
   - Backend server on http://localhost:5000
   - Frontend development server on http://localhost:3000

### VS Code Tasks

Use the configured VS Code tasks:
- **Start Backend Server** - Starts the Node.js server
- **Start Frontend Development Server** - Starts React dev server
- **Start Full Application** - Starts both servers simultaneously
- **Build Frontend for Production** - Creates optimized build
- **Install Playwright Browsers** - Downloads browser binaries

## Production Deployment

### Deploy to Render

1. **Connect Repository**: Link your GitHub repository to Render

2. **Use render.yaml**: The included `render.yaml` file configures automatic deployment with:
   - Environment: Node.js
   - Build command: Installs dependencies, builds frontend, installs Playwright
   - Start command: Starts the production server
   - Environment variables for production configuration

3. **Environment Variables**: Set these in Render dashboard:
   - `NODE_ENV=production`
   - `PORT=5000` 
   - `API_BASE_URL=https://your-app.onrender.com`

4. **Deploy**: Push to your main branch or trigger manual deploy

### Alternative: Docker Deployment

Build and run with Docker:

```bash
# Build image
docker build -t copilot-auditor .

# Run container
docker run -p 5000:5000 -e NODE_ENV=production copilot-auditor
```

### Manual Production Setup

1. Build frontend:
   ```bash
   cd frontend && npm install && npm run build
   ```

2. Install backend dependencies:
   ```bash
   cd backend && npm install
   ```

3. Install Playwright:
   ```bash
   cd backend && npx playwright install
   ```

4. Start production server:
   ```bash
   cd backend && NODE_ENV=production npm start
   ```

## Usage

### Starting Tests

1. Navigate to **Test Runner**
2. Enter target URL
3. Select test type:
   - **Full Scan**: Comprehensive testing
   - **Performance**: Load time and metrics analysis  
   - **Accessibility**: WCAG compliance checks
   - **Quick Check**: Basic functionality test
4. Click "Start Test"

### Monitoring Progress

1. Go to **Test Results** 
2. View real-time progress updates
3. See detailed results when complete
4. Download PDF reports

### Custom Actions

1. Open **Action Runner**
2. Enter target URL
3. Add actions (click, type, select, etc.)
4. Configure selectors and options
5. Execute action sequence
6. View results and screenshots

### Analytics

1. Check **Reports & Analytics**
2. View test statistics and trends
3. Analyze success rates and performance
4. Export data in multiple formats

## Configuration

### Environment Variables

- `NODE_ENV` - Environment (development/production)
- `PORT` - Server port (default: 5000)
- `API_BASE_URL` - Frontend API URL for production

### Database

SQLite database automatically created at `backend/database/copilot_auditor.db` with tables:
- `test_sessions` - Test session metadata
- `test_results` - Individual test results  
- `performance_metrics` - Performance measurements
- `accessibility_issues` - Accessibility violations

## Technology Stack

- **Backend**: Node.js, Express, Playwright, SQLite
- **Frontend**: React, TypeScript, Material-UI, Axios
- **Deployment**: Render, Docker
- **Development**: VS Code, npm scripts

## Contributing

1. Fork the repository
2. Create feature branch: `git checkout -b feature-name`
3. Commit changes: `git commit -am 'Add feature'`
4. Push branch: `git push origin feature-name`
5. Submit pull request

## License

MIT License - see LICENSE file for details.

---

**Live Demo**: [Deploy to Render](https://render.com) using the included configuration files.
