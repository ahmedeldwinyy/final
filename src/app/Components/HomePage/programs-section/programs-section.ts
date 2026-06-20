import { Component, Input } from '@angular/core';
import { MainHeading } from '../../Gloable/main-heading/main-heading';
import { ProgramBox } from './program-box/program-box';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-programs-section',
  standalone: true,
  imports: [CommonModule, MainHeading, ProgramBox],
  templateUrl: './programs-section.html',
  styleUrls: ['./programs-section.css'],
})
export class ProgramsSection {}
