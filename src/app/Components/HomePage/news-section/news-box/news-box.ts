import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-news-box',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './news-box.html',
  styleUrls: ['./news-box.css'],
})
export class NewsBox {
  @Input() content = { title: '', label: '', date: '' };
}
