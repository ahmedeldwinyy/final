import { Component } from '@angular/core';
import { StatusBox } from './status-box/status-box';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-status-section',
  standalone: true,
  imports: [CommonModule, StatusBox],
  templateUrl: './status-section.html',
  styleUrls: ['./status-section.css'],
})
export class StatusSection {}
