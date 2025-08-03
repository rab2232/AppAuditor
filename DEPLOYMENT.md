# Deployment Guide for Copilot Auditor

## Deploy to Render

### Prerequisites
- GitHub account
- Render account (free tier available)
- Git repository with your code

### Step 1: Prepare Repository

1. **Create GitHub Repository**
   ```bash
   git init
   git add .
   git commit -m "Initial commit: Copilot Auditor web testing platform"
   git branch -M main
   git remote add origin https://github.com/YOUR_USERNAME/copilot-auditor.git
   git push -u origin main
   ```

2. **Ensure all files are committed**
   - Backend code with package.json
   - Frontend built application
   - render.yaml configuration
   - README.md with instructions

### Step 2: Deploy on Render

1. **Connect to Render**
   - Go to [render.com](https://render.com)
   - Sign up/Sign in with GitHub
   - Click "New +" → "Web Service"

2. **Configure Service**
   - Connect your GitHub repository
   - Select the repository: `copilot-auditor`
   - Render will automatically detect the `render.yaml` file

3. **Deployment Settings** (automatically configured via render.yaml)
   - **Environment**: Node.js
   - **Build Command**: 
     ```bash
     cd backend && npm install && cd ../frontend && npm install && npm run build && cd ../backend && npx playwright install --with-deps
     ```
   - **Start Command**: `cd backend && npm start`
   - **Environment Variables**:
     - `NODE_ENV=production`
     - `PORT=5000`

4. **Deploy**
   - Click "Create Web Service"
   - Render will start building and deploying
   - Build process takes 5-10 minutes (due to Playwright browser installation)

### Step 3: Access Your Application

1. **Get URL**
   - Render provides a URL like: `https://copilot-auditor-XXXX.onrender.com`
   - This URL is automatically assigned

2. **Test Application**
   - Open the provided URL
   - Test all features:
     - Dashboard view
     - Test runner (start a test)
     - Test results viewing
     - Action runner
     - Reports & analytics

### Step 4: Custom Domain (Optional)

1. **Add Custom Domain**
   - Go to your service settings
   - Add your custom domain
   - Update DNS settings as instructed

### Environment Variables

The application uses these environment variables:

| Variable | Description | Default |
|----------|-------------|---------|
| `NODE_ENV` | Environment mode | `production` |
| `PORT` | Server port | `5000` |

### Troubleshooting

#### Build Issues
- **Playwright installation fails**: Use `--with-deps` flag
- **Frontend build fails**: Check React dependencies
- **Memory issues**: Consider upgrading to a paid plan

#### Runtime Issues
- **500 errors**: Check logs in Render dashboard
- **Database issues**: SQLite file is created automatically
- **Slow performance**: Playwright tests can be resource-intensive

#### Common Solutions
1. **Build timeout**: Upgrade to paid plan for longer build times
2. **Memory limit**: Use starter plan or higher
3. **Missing dependencies**: Ensure package.json files are complete

### Monitoring

1. **Access Logs**
   - Go to Render dashboard
   - Select your service
   - View "Logs" tab for real-time output

2. **Health Check**
   - Render automatically monitors: `https://your-app.onrender.com/api/health`
   - Returns service status and uptime

### Updating Application

1. **Automatic Deployment**
   - Push changes to main branch
   - Render automatically rebuilds and deploys
   - Zero-downtime deployment

2. **Manual Deployment**
   - Go to Render dashboard
   - Click "Manual Deploy" button
   - Select branch to deploy

### Performance Notes

- **Cold Start**: Free tier services sleep after 30 minutes of inactivity
- **Warmup Time**: First request may take 10-30 seconds
- **Upgrade Benefits**: Paid plans eliminate cold starts

### Support

For deployment issues:
- Check Render documentation: [render.com/docs](https://render.com/docs)
- Review application logs in Render dashboard
- Ensure all dependencies are properly specified

---

**Your Copilot Auditor is now live and ready for web testing!**
