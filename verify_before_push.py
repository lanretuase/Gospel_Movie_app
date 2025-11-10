#!/usr/bin/env python3
"""
Pre-Push Verification Script
Checks for common issues before pushing to GitHub
"""

import os
import sys
from pathlib import Path

class Colors:
    GREEN = '\033[92m'
    RED = '\033[91m'
    YELLOW = '\033[93m'
    BLUE = '\033[94m'
    ENDC = '\033[0m'
    BOLD = '\033[1m'

def check_file(path, should_exist=True):
    """Check if file exists"""
    exists = Path(path).exists()
    if should_exist:
        if exists:
            print(f"{Colors.GREEN}✓{Colors.ENDC} {path} exists")
            return True
        else:
            print(f"{Colors.RED}✗{Colors.ENDC} {path} missing")
            return False
    else:
        if not exists:
            print(f"{Colors.GREEN}✓{Colors.ENDC} {path} excluded (good)")
            return True
        else:
            print(f"{Colors.YELLOW}⚠{Colors.ENDC} {path} exists (should be in .gitignore)")
            return True

def check_gitignore():
    """Check if .gitignore exists and contains required entries"""
    print(f"\n{Colors.BOLD}Checking .gitignore...{Colors.ENDC}")
    
    if not Path('.gitignore').exists():
        print(f"{Colors.RED}✗ .gitignore not found!{Colors.ENDC}")
        return False
    
    with open('.gitignore', 'r') as f:
        content = f.read()
    
    required = ['.env', 'venv/', '*.db', '*.sqlite', 'instance/', '__pycache__']
    all_present = True
    
    for item in required:
        if item in content:
            print(f"{Colors.GREEN}✓{Colors.ENDC} .gitignore contains: {item}")
        else:
            print(f"{Colors.RED}✗{Colors.ENDC} .gitignore missing: {item}")
            all_present = False
    
    return all_present

def check_env_file():
    """Check .env and .env.example"""
    print(f"\n{Colors.BOLD}Checking environment files...{Colors.ENDC}")
    
    has_example = check_file('.env.example', should_exist=True)
    
    if Path('.env').exists():
        print(f"{Colors.YELLOW}⚠{Colors.ENDC} .env exists (ensure it's in .gitignore)")
        with open('.gitignore', 'r') as f:
            if '.env' in f.read():
                print(f"{Colors.GREEN}✓{Colors.ENDC} .env is in .gitignore")
            else:
                print(f"{Colors.RED}✗{Colors.ENDC} .env NOT in .gitignore!")
                return False
    
    return has_example

def check_database():
    """Check database files"""
    print(f"\n{Colors.BOLD}Checking database files...{Colors.ENDC}")
    
    db_files = list(Path('.').rglob('*.db')) + list(Path('.').rglob('*.sqlite'))
    
    if db_files:
        print(f"{Colors.YELLOW}⚠{Colors.ENDC} Found {len(db_files)} database file(s)")
        for db in db_files:
            print(f"  - {db}")
        print(f"{Colors.BLUE}ℹ{Colors.ENDC} Ensure these are in .gitignore")
    else:
        print(f"{Colors.GREEN}✓{Colors.ENDC} No database files in main directory")
    
    return True

def check_secrets():
    """Check for potential secrets in code"""
    print(f"\n{Colors.BOLD}Scanning for potential secrets...{Colors.ENDC}")
    
    danger_patterns = [
        ('password =', 'Hardcoded password'),
        ('api_key =', 'Hardcoded API key'),
        ('secret_key =', 'Hardcoded secret key'),
        ('SECRET_KEY =', 'Hardcoded SECRET_KEY'),
        ('stripe_secret', 'Stripe secret key')
    ]
    
    issues = []
    
    for py_file in Path('.').rglob('*.py'):
        if 'venv' in str(py_file) or '.venv' in str(py_file):
            continue
        
        try:
            with open(py_file, 'r', encoding='utf-8') as f:
                content = f.read()
                for pattern, description in danger_patterns:
                    if pattern in content.lower() and 'os.environ' not in content:
                        issues.append((py_file, description))
        except:
            pass
    
    if issues:
        print(f"{Colors.YELLOW}⚠{Colors.ENDC} Found potential secrets:")
        for file, desc in issues:
            print(f"  - {file}: {desc}")
        print(f"{Colors.BLUE}ℹ{Colors.ENDC} Review these files manually")
    else:
        print(f"{Colors.GREEN}✓{Colors.ENDC} No obvious secrets found")
    
    return True

def check_required_files():
    """Check for required documentation"""
    print(f"\n{Colors.BOLD}Checking required files...{Colors.ENDC}")
    
    required = [
        'README.md',
        'LICENSE',
        '.gitignore',
        'requirements.txt',
        'main.py',
        '.env.example'
    ]
    
    all_present = True
    for file in required:
        if not check_file(file, should_exist=True):
            all_present = False
    
    return all_present

def check_venv():
    """Check virtual environment"""
    print(f"\n{Colors.BOLD}Checking virtual environment...{Colors.ENDC}")
    
    if Path('venv').exists() or Path('.venv').exists():
        print(f"{Colors.YELLOW}⚠{Colors.ENDC} Virtual environment exists")
        with open('.gitignore', 'r') as f:
            content = f.read()
            if 'venv' in content or '.venv' in content:
                print(f"{Colors.GREEN}✓{Colors.ENDC} venv is in .gitignore")
            else:
                print(f"{Colors.RED}✗{Colors.ENDC} venv NOT in .gitignore!")
                return False
    else:
        print(f"{Colors.GREEN}✓{Colors.ENDC} No venv in main directory")
    
    return True

def main():
    """Main verification function"""
    print(f"\n{Colors.BOLD}{Colors.BLUE}{'='*60}{Colors.ENDC}")
    print(f"{Colors.BOLD}{Colors.BLUE}Gospel Movies - Pre-Push Verification{Colors.ENDC}")
    print(f"{Colors.BOLD}{Colors.BLUE}{'='*60}{Colors.ENDC}\n")
    
    checks = [
        ('Required Files', check_required_files),
        ('.gitignore', check_gitignore),
        ('Environment Files', check_env_file),
        ('Database Files', check_database),
        ('Virtual Environment', check_venv),
        ('Potential Secrets', check_secrets)
    ]
    
    results = []
    for name, check_func in checks:
        try:
            result = check_func()
            results.append((name, result))
        except Exception as e:
            print(f"{Colors.RED}✗ Error checking {name}: {e}{Colors.ENDC}")
            results.append((name, False))
    
    # Summary
    print(f"\n{Colors.BOLD}{'='*60}{Colors.ENDC}")
    print(f"{Colors.BOLD}SUMMARY{Colors.ENDC}")
    print(f"{Colors.BOLD}{'='*60}{Colors.ENDC}\n")
    
    passed = sum(1 for _, result in results if result)
    total = len(results)
    
    for name, result in results:
        status = f"{Colors.GREEN}PASS{Colors.ENDC}" if result else f"{Colors.RED}FAIL{Colors.ENDC}"
        print(f"{name:.<40} {status}")
    
    print(f"\n{Colors.BOLD}Results: {passed}/{total} checks passed{Colors.ENDC}\n")
    
    if passed == total:
        print(f"{Colors.GREEN}{Colors.BOLD}✓ All checks passed! Safe to push to GitHub.{Colors.ENDC}\n")
        print(f"{Colors.BLUE}Run these commands to push:{Colors.ENDC}")
        print(f"  git init")
        print(f"  git add .")
        print(f"  git commit -m \"Initial commit: Gospel Movies streaming platform\"")
        print(f"  git remote add origin https://github.com/lanretuase/Gospel_Movie_app.git")
        print(f"  git branch -M main")
        print(f"  git push -u origin main\n")
        return 0
    else:
        print(f"{Colors.YELLOW}{Colors.BOLD}⚠ Some checks failed. Review issues before pushing.{Colors.ENDC}\n")
        return 1

if __name__ == "__main__":
    sys.exit(main())
