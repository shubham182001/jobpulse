import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { ToastrService } from 'ngx-toastr';
import { DashboardService } from '../services/dasboard.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard implements OnInit {

  user: any = null;
  activeTab: 'dashboard' | 'myjobs' | 'trigger' | 'reset' = 'dashboard';

  allJobs: any[] = [];
  myJobs: any[] = [];

  loadingJobs = false;
  loadingMyJobs = false;

  agentQuery = 'find jobs for zoho';
  agentRunning = false;
  agentResult = '';

  constructor(
    private auth: AuthService,
    private dashboardService: DashboardService,
    private toastr: ToastrService,
    private router: Router,
    private cdr: ChangeDetectorRef
  ) { }

  ngOnInit() {
    // Load user from auth service
    this.user = this.auth.getUser();

    // Redirect if not logged in
    if (!this.user || !this.user.user) {
      this.toastr.error('Please login first');
      this.router.navigate(['/auth']);
      return;
    }

    // Defer async load until after initial change detection completes
    // This prevents NG0100 ExpressionChangedAfterItHasBeenCheckedError
    setTimeout(() => {
      this.loadAllJobs();
    });
  }

  setTab(tab: 'dashboard' | 'myjobs' | 'trigger' | 'reset') {
    this.activeTab = tab;
    this.cdr.detectChanges();

    if (tab === 'dashboard') this.loadAllJobs();
    if (tab === 'myjobs') this.loadMyJobs();
  }

  loadAllJobs() {
    this.loadingJobs = true;
    this.cdr.detectChanges();

    this.dashboardService.getAllJobs().subscribe({
      next: (jobs) => {
        this.allJobs = jobs || [];
        this.loadingJobs = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.loadingJobs = false;
        this.cdr.detectChanges();
        this.toastr.error(err?.error?.error || 'Failed to load jobs');
      }
    });
  }

  loadMyJobs() {
    const userId = this.user?.user?.id;
    if (!userId) {
      this.toastr.error('User not found. Please login again.');
      this.router.navigate(['/auth']);
      return;
    }

    this.loadingMyJobs = true;
    this.cdr.detectChanges();

    this.dashboardService.getMyJobs(userId).subscribe({
      next: (jobs) => {
        this.myJobs = jobs || [];
        this.loadingMyJobs = false;
        this.cdr.detectChanges();
      },
      error: (err) => {
        this.loadingMyJobs = false;
        this.cdr.detectChanges();
        this.toastr.error(err?.error?.error || 'Failed to load your jobs');
      }
    });
  }

  triggerAgent() {
    if (!this.agentQuery || !this.agentQuery.trim()) {
      this.toastr.warning('Please enter a query for the agent.');
      return;
    }

    const userId = this.user?.user?.id;
    if (!userId) {
      this.toastr.error('User not found. Please login again.');
      this.router.navigate(['/auth']);
      return;
    }

    this.agentRunning = true;
    this.agentResult = '';
    this.cdr.detectChanges();

    this.dashboardService.runAgent(this.agentQuery.trim(), userId).subscribe({
      next: (res) => {
        this.agentResult = res?.result || 'No result returned.';
        this.agentRunning = false;
        this.cdr.detectChanges();
        this.toastr.success('Agent completed!');
        this.loadAllJobs();
      },
      error: (err) => {
        this.agentRunning = false;
        this.cdr.detectChanges();
        this.toastr.error(err?.error?.error || 'Agent failed');
      }
    });
  }

  resetPreferences() {
    if (!confirm('Are you sure? This will clear all your preferences.')) return;

    const userId = this.user?.user?.id;
    if (!userId) {
      this.toastr.error('User not found. Please login again.');
      this.router.navigate(['/auth']);
      return;
    }

    this.dashboardService.resetPreferences(userId).subscribe({
      next: () => {
        this.toastr.success('Preferences reset successfully');
      },
      error: (err) => {
        this.toastr.error(err?.error?.error || 'Failed to reset preferences');
      }
    });
  }

  logout() {
    this.auth.logout();
    this.router.navigate(['/auth']);
  }
}