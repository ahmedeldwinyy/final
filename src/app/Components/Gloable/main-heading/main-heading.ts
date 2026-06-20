import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-main-heading',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './main-heading.html',
  styleUrls: ['./main-heading.css'],
})
export class MainHeading {
  @Input() title: string = '';
}
