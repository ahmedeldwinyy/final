import { Component, Input } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-program-box',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './program-box.html',
  styleUrls: ['./program-box.css'],
})
export class ProgramBox {
  @Input() content = { title: '', image: 1, des: '' };
}
