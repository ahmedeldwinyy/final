import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-about-box',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './about-box.html',
  styleUrls: ['./about-box.css'],
})
export class AboutBox {
  @Input() content = { title: '', image: 1, des: '' };
}
