#!/usr/bin/env python3
"""
Gospel Movies - Setup Script
Automated setup for local development environment
"""

import os
import sys
import subprocess
import platform
from pathlib import Path

class Colors:
    """Terminal color codes"""
    HEADER = '\033[95m'
    OKBLUE = '\033[94m'
    OKCYAN = '\033[96m'
    OKGREEN = '\033[92m'
    WARNING = '\033[93m'
    FAIL = '\033[91m'
    ENDC = '\033[0m'
    BOLD = '\033[1m'

def print_header(message):
    """Print formatted header"""
    print(f"\n{Colors.HEADER}{Colors.BOLD}{'='*60}{Colors.ENDC}")
    print(f"{Colors.HEADER}{Colors.BOLD}{message:^60}{Colors.ENDC}")
    print(f"{Colors.HEADER}{Colors.BOLD}{'='*60}{Colors.ENDC}\n")

def print_success(message):
    """Print success message"""
    print(f"{Colors.OKGREEN}✓ {message}{Colors.ENDC}")

def print_error(message):
    """Print error message"""
    print(f"{Colors.FAIL}✗ {message}{Colors.ENDC}")

def print_info(message):
    """Print info message"""
    print(f"{Colors.OKCYAN}ℹ {message}{Colors.ENDC}")

def print_warning(message):
    """Print warning message"""
    print(f"{Colors.WARNING}⚠ {message}{Colors.ENDC}")

def check_python_version():
    """Check if Python version is 3.8 or higher"""
    print_info("Checking Python version...")
    version = sys.version_info
    if version.major < 3 or (version.major == 3 and version.minor < 8):
        print_error(f"Python 3.8+ required. You have Python {version.major}.{version.minor}")
        return False
    print_success(f"Python {version.major}.{version.minor}.{version.micro} detected")
    return True

def check_pip():
    """Check if pip is installed"""
    print_info("Checking pip installation...")
    try:
        subprocess.run([sys.executable, "-m", "pip", "--version"], 
                      check=True, capture_output=True)
        print_success("pip is installed")
        return True
    except subprocess.CalledProcessError:
        print_error("pip is not installed")
        return False

def create_virtual_environment():
    """Create virtual environment"""
    print_info("Creating virtual environment...")
    venv_path = Path("venv")
    
    if venv_path.exists():
        print_warning("Virtual environment already exists")
        return True
    
    try:
        subprocess.run([sys.executable, "-m", "venv", "venv"], check=True)
        print_success("Virtual environment created successfully")
        return True
    except subprocess.CalledProcessError as e:
        print_error(f"Failed to create virtual environment: {e}")
        return False

def get_venv_python():
    """Get path to virtual environment Python executable"""
    system = platform.system()
    if system == "Windows":
        return Path("venv/Scripts/python.exe")
    else:
        return Path("venv/bin/python")

def get_venv_pip():
    """Get path to virtual environment pip"""
    system = platform.system()
    if system == "Windows":
        return Path("venv/Scripts/pip.exe")
    else:
        return Path("venv/bin/pip")

def install_dependencies():
    """Install project dependencies"""
    print_info("Installing dependencies...")
    pip_path = get_venv_pip()
    
    if not pip_path.exists():
        print_error("Virtual environment pip not found")
        return False
    
    try:
        # Upgrade pip
        print_info("Upgrading pip...")
        subprocess.run([str(pip_path), "install", "--upgrade", "pip"], check=True)
        
        # Install requirements
        print_info("Installing requirements.txt...")
        subprocess.run([str(pip_path), "install", "-r", "requirements.txt"], check=True)
        
        print_success("Dependencies installed successfully")
        return True
    except subprocess.CalledProcessError as e:
        print_error(f"Failed to install dependencies: {e}")
        return False

def create_env_file():
    """Create .env file from .env.example"""
    print_info("Setting up environment variables...")
    
    env_path = Path(".env")
    env_example_path = Path(".env.example")
    
    if env_path.exists():
        print_warning(".env file already exists")
        return True
    
    if not env_example_path.exists():
        print_error(".env.example not found")
        return False
    
    try:
        # Copy .env.example to .env
        with open(env_example_path, 'r') as src:
            content = src.read()
        
        with open(env_path, 'w') as dst:
            dst.write(content)
        
        print_success(".env file created from .env.example")
        print_warning("Please update .env with your configuration")
        return True
    except Exception as e:
        print_error(f"Failed to create .env file: {e}")
        return False

def create_instance_folder():
    """Create instance folder for database"""
    print_info("Creating instance folder...")
    
    instance_path = Path("instance")
    if instance_path.exists():
        print_warning("Instance folder already exists")
        return True
    
    try:
        instance_path.mkdir(exist_ok=True)
        print_success("Instance folder created")
        return True
    except Exception as e:
        print_error(f"Failed to create instance folder: {e}")
        return False

def print_next_steps():
    """Print next steps after setup"""
    print_header("Setup Complete!")
    
    print(f"\n{Colors.OKGREEN}Next Steps:{Colors.ENDC}\n")
    
    steps = [
        "1. Activate the virtual environment:",
        "   Windows: .\\venv\\Scripts\\activate",
        "   macOS/Linux: source venv/bin/activate",
        "",
        "2. Update .env file with your configuration",
        "   Edit the .env file with your settings",
        "",
        "3. Run the application:",
        "   python main.py",
        "",
        "4. Open your browser and visit:",
        "   http://localhost:5000",
        "",
        "5. Demo account credentials:",
        "   Username: demo@gospelmovies.com",
        "   Password: demo123"
    ]
    
    for step in steps:
        print(f"   {step}")
    
    print(f"\n{Colors.OKCYAN}For more information, see README.md{Colors.ENDC}\n")

def main():
    """Main setup function"""
    print_header("Gospel Movies - Setup Script")
    
    # Check prerequisites
    if not check_python_version():
        sys.exit(1)
    
    if not check_pip():
        sys.exit(1)
    
    # Setup steps
    steps = [
        ("Creating virtual environment", create_virtual_environment),
        ("Installing dependencies", install_dependencies),
        ("Creating .env file", create_env_file),
        ("Creating instance folder", create_instance_folder)
    ]
    
    for step_name, step_func in steps:
        print_info(f"\n{step_name}...")
        if not step_func():
            print_error(f"Setup failed at: {step_name}")
            sys.exit(1)
    
    # Print next steps
    print_next_steps()

if __name__ == "__main__":
    try:
        main()
    except KeyboardInterrupt:
        print_error("\n\nSetup interrupted by user")
        sys.exit(1)
    except Exception as e:
        print_error(f"\n\nUnexpected error: {e}")
        sys.exit(1)
