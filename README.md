# AfyaLink AI

## Backend & Database Engineer Role

This repository is being prepared as the shared backend foundation for the AfyaLink AI platform.

### What has been scaffolded
- Django project: `afyalink`
- Django app: `core`
- Custom user model with role support
- Initial models for patients, hospitals, ambulances, blood inventory, resources, referrals, and AI assessments
- Django REST Framework and JWT authentication configuration
- API router and base viewsets

### Backend setup

1. Create a Python virtual environment:
```powershell
python -m venv .venv
.\.venv\Scripts\Activate.ps1
```
2. Install dependencies:
```powershell
pip install -r requirements.txt
```
3. Copy environment variables:
```powershell
Copy-Item .env.example .env
```
4. Update `.env` with your PostgreSQL credentials and secret key.
5. Run migrations:
```powershell
python manage.py migrate
```
6. Create a superuser:
```powershell
python manage.py createsuperuser
```
7. Run the development server:
```powershell
python manage.py runserver
```

### Branch workflow
- Stay on your backend branch
- Create feature branches for each task
- Pull `main` frequently
- Use PRs to merge code when ready

### Next backend priorities
1. Finalize database schema and relations
2. Implement authentication and role-based access
3. Build API endpoints for core models
4. Coordinate with Research/AI/Frontend teams on data contracts
5. Add automated tests for models and endpoints
