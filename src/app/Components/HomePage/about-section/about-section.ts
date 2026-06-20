import { Component } from '@angular/core';
import { MainHeading } from '../../Gloable/main-heading/main-heading';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-about-section',
  standalone: true,
  imports: [CommonModule, MainHeading],
  templateUrl: './about-section.html',
  styleUrls: ['./about-section.css'],
})
export class AboutSection {}
