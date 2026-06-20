import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-status-box',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './status-box.html',
  styleUrls: ['./status-box.css'],
})
export class StatusBox {
  @Input() content = { title: '', image: 1, des: '' };
}
