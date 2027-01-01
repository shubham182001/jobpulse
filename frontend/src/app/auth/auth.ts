import { Component, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../services/auth.service';
import { ToastrService } from 'ngx-toastr';
import { BehaviorSubject } from 'rxjs';
import { Router } from '@angular/router';

@Component({
  selector: 'app-auth',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './auth.html',
  styleUrl: './auth.css',
})
export class Auth {

  isLoginMode = true;
  loginEmail = '';
  loginPassword = '';
  firstName = '';
  lastName = '';
  email = '';
  password = '';
  phoneNumber = '';
  skills = '';
  preferredRoles = '';
  preferredLocations = '';
  minSalary: number | null = null;
  remoteOk = true;
  experienceYears: number | null = null;
  education = '';

  loading$ = new BehaviorSubject<boolean>(false);

  // Validation error messages
  errors: { [key: string]: string } = {};

  constructor(
    private auth: AuthService,
    private toastr: ToastrService,
    private cdr: ChangeDetectorRef,
    private router: Router
  ) { }

  toggleMode() {
    this.isLoginMode = !this.isLoginMode;
    this.clearErrors();
  }

  // ---------- Helper validation methods ----------

  private clearErrors() {
    this.errors = {};
  }

  private isValidEmail(email: string): boolean {
    const emailRegex = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
    return emailRegex.test(email);
  }

  private isValidPhone(phone: string): boolean {
    // Accepts 10-15 digits, optional +, spaces, dashes, parentheses
    const phoneRegex = /^\+?[\d\s\-()]{10,15}$/;
    return phoneRegex.test(phone);
  }

  private isStrongPassword(password: string): boolean {
    // At least 8 chars, 1 uppercase, 1 lowercase, 1 digit, 1 special char
    const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[@$!%*?&#^()_\-+=])[A-Za-z\d@$!%*?&#^()_\-+=]{8,}$/;
    return passwordRegex.test(password);
  }

  private isValidName(name: string): boolean {
    // Letters, spaces, hyphens, apostrophes, 2-50 chars
    const nameRegex = /^[A-Za-z][A-Za-z\s'-]{1,49}$/;
    return nameRegex.test(name);
  }

  private isValidUrl(url: string): boolean {
    try {
      new URL(url);
      return true;
    } catch {
      return false;
    }
  }

  private parseCommaSeparated(value: string): string[] {
    return value
      ? value.split(',').map(s => s.trim()).filter(s => s)
      : [];
  }

  // ---------- Login validation ----------

  private validateLogin(): boolean {
    this.clearErrors();

    if (!this.loginEmail || !this.loginEmail.trim()) {
      this.errors['loginEmail'] = 'Email is required.';
    } else if (!this.isValidEmail(this.loginEmail.trim())) {
      this.errors['loginEmail'] = 'Please enter a valid email address.';
    } else if (this.loginEmail.trim().length > 254) {
      this.errors['loginEmail'] = 'Email must not exceed 254 characters.';
    }

    if (!this.loginPassword) {
      this.errors['loginPassword'] = 'Password is required.';
    } else if (this.loginPassword.length < 8) {
      this.errors['loginPassword'] = 'Password must be at least 8 characters.';
    } else if (this.loginPassword.length > 128) {
      this.errors['loginPassword'] = 'Password must not exceed 128 characters.';
    }

    if (Object.keys(this.errors).length > 0) {
      this.toastr.error('Please fix the validation errors.');
      return false;
    }
    return true;
  }

  // ---------- Register validation ----------

  private validateRegister(): boolean {
    this.clearErrors();

    // First Name
    if (!this.firstName || !this.firstName.trim()) {
      this.errors['firstName'] = 'First name is required.';
    } else if (!this.isValidName(this.firstName.trim())) {
      this.errors['firstName'] = 'First name must be 2-50 characters and contain only letters, spaces, hyphens, or apostrophes.';
    }

    // Last Name
    if (!this.lastName || !this.lastName.trim()) {
      this.errors['lastName'] = 'Last name is required.';
    } else if (!this.isValidName(this.lastName.trim())) {
      this.errors['lastName'] = 'Last name must be 2-50 characters and contain only letters, spaces, hyphens, or apostrophes.';
    }

    // Email
    if (!this.email || !this.email.trim()) {
      this.errors['email'] = 'Email is required.';
    } else if (!this.isValidEmail(this.email.trim())) {
      this.errors['email'] = 'Please enter a valid email address.';
    } else if (this.email.trim().length > 254) {
      this.errors['email'] = 'Email must not exceed 254 characters.';
    }

    // Password
    if (!this.password) {
      this.errors['password'] = 'Password is required.';
    } else if (this.password.length < 8) {
      this.errors['password'] = 'Password must be at least 8 characters.';
    } else if (this.password.length > 128) {
      this.errors['password'] = 'Password must not exceed 128 characters.';
    } else if (!this.isStrongPassword(this.password)) {
      this.errors['password'] = 'Password must contain at least one uppercase letter, one lowercase letter, one digit, and one special character.';
    }

    // Phone Number
    if (!this.phoneNumber || !this.phoneNumber.trim()) {
      this.errors['phoneNumber'] = 'Phone number is required.';
    } else if (!this.isValidPhone(this.phoneNumber.trim())) {
      this.errors['phoneNumber'] = 'Please enter a valid phone number (10-15 digits, may include +, spaces, dashes, or parentheses).';
    }

    // Skills
    const skillsArr = this.parseCommaSeparated(this.skills);
    if (skillsArr.length > 50) {
      this.errors['skills'] = 'You can add a maximum of 50 skills.';
    }
    for (const skill of skillsArr) {
      if (skill.length > 50) {
        this.errors['skills'] = `Skill "${skill}" is too long (max 50 characters).`;
        break;
      }
    }

    // Preferred Roles
    const rolesArr = this.parseCommaSeparated(this.preferredRoles);
    if (rolesArr.length > 20) {
      this.errors['preferredRoles'] = 'You can add a maximum of 20 preferred roles.';
    }
    for (const role of rolesArr) {
      if (role.length > 100) {
        this.errors['preferredRoles'] = `Role "${role}" is too long (max 100 characters).`;
        break;
      }
    }

    // Preferred Locations
    const locationsArr = this.parseCommaSeparated(this.preferredLocations);
    if (locationsArr.length > 20) {
      this.errors['preferredLocations'] = 'You can add a maximum of 20 preferred locations.';
    }
    for (const loc of locationsArr) {
      if (loc.length > 100) {
        this.errors['preferredLocations'] = `Location "${loc}" is too long (max 100 characters).`;
        break;
      }
    }

    // Min Salary
    if (this.minSalary !== null && this.minSalary !== undefined) {
      if (isNaN(Number(this.minSalary))) {
        this.errors['minSalary'] = 'Minimum salary must be a valid number.';
      } else if (this.minSalary < 0) {
        this.errors['minSalary'] = 'Minimum salary cannot be negative.';
      } else if (this.minSalary > 100000000) {
        this.errors['minSalary'] = 'Minimum salary seems unrealistically high.';
      }
    }

    // Experience Years
    if (this.experienceYears !== null && this.experienceYears !== undefined) {
      if (isNaN(Number(this.experienceYears))) {
        this.errors['experienceYears'] = 'Experience years must be a valid number.';
      } else if (this.experienceYears < 0) {
        this.errors['experienceYears'] = 'Experience years cannot be negative.';
      } else if (this.experienceYears > 60) {
        this.errors['experienceYears'] = 'Experience years cannot exceed 60.';
      } else if (!Number.isInteger(Number(this.experienceYears))) {
        this.errors['experienceYears'] = 'Experience years must be a whole number.';
      }
    }

    // Education
    if (this.education && this.education.length > 200) {
      this.errors['education'] = 'Education must not exceed 200 characters.';
    }

    if (Object.keys(this.errors).length > 0) {
      this.toastr.error('Please fix the validation errors.');
      return false;
    }
    return true;
  }

  // ---------- Register ----------

  register() {
    if (!this.validateRegister()) {
      this.cdr.detectChanges();
      return;
    }

    this.loading$.next(true);

    const payload = {
      firstName: this.firstName.trim(),
      lastName: this.lastName.trim(),
      email: this.email.trim().toLowerCase(),
      password: this.password,
      phoneNumber: this.phoneNumber.trim(),
      skills: this.parseCommaSeparated(this.skills),
      preferredRoles: this.parseCommaSeparated(this.preferredRoles),
      preferredLocations: this.parseCommaSeparated(this.preferredLocations),
      minSalary: this.minSalary,
      remoteOk: this.remoteOk,
      experienceYears: this.experienceYears,
      education: this.education ? this.education.trim() : ''
    };

    this.auth.register(payload).subscribe({
      next: () => {
        this.loading$.next(false);
        this.cdr.detectChanges();
        this.toastr.success('Registration successful!');
        this.isLoginMode = true;
        this.resetRegisterForm();
      },
      error: (err) => {
        this.loading$.next(false);
        this.cdr.detectChanges();
        this.toastr.error(err.error?.error || 'Registration failed');
      }
    });
  }

  // ---------- Login ----------

  login() {
    if (!this.validateLogin()) {
      this.cdr.detectChanges();
      return;
    }

    this.loading$.next(true);

    this.auth.login(this.loginEmail.trim().toLowerCase(), this.loginPassword).subscribe({
      next: (res) => {
        this.loading$.next(false);
        this.cdr.detectChanges();
        this.auth.saveUser(res);
        this.toastr.success('Login successful!');
        setTimeout(() => {
          this.router.navigate(['/dashboard']);
        }, 800);
      },
      error: (err) => {
        this.loading$.next(false);
        this.cdr.detectChanges();
        alert(JSON.stringify(err));
        this.toastr.error(err.error?.error || 'Internal Server Error, Please Try again Later');
      }
    });
  }

  // ---------- Reset helpers ----------

  private resetRegisterForm() {
    this.firstName = '';
    this.lastName = '';
    this.email = '';
    this.password = '';
    this.phoneNumber = '';
    this.skills = '';
    this.preferredRoles = '';
    this.preferredLocations = '';
    this.minSalary = null;
    this.remoteOk = true;
    this.experienceYears = null;
    this.education = '';
    this.clearErrors();
  }
}