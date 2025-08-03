<!-- Use this file to provide workspace-specific custom instructions to Copilot. For more details, visit https://code.visualstudio.com/docs/copilot/copilot-customization#_use-a-githubcopilotinstructionsmd-file -->

# Copilot Auditor Project Instructions

This is a full-stack web testing platform called "Copilot Auditor" with the following architecture:

## Backend
- Node.js/Express server
- Playwright for browser automation
- SQLite database for test results storage
- RESTful API endpoints for test management

## Frontend
- React application with Material-UI components
- Test management interface
- Real-time status updates
- Report viewing capabilities

## Key Features
- Automated web testing with Playwright
- Real-time test status tracking
- PDF report generation
- UI action execution
- SQLite data persistence
- Render.com deployment ready

## API Endpoints
- POST /start-test - Start test sessions
- GET /test-status/:id - Get test progress
- GET /test-report/:id - Download reports
- POST /execute-action - Perform UI actions

When working on this project, please:
1. Follow REST API best practices
2. Use async/await for asynchronous operations
3. Implement proper error handling
4. Use Material-UI components consistently
5. Maintain responsive design principles
6. Include proper TypeScript types where applicable
