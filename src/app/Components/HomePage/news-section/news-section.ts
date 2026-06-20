import { Component } from '@angular/core';
import { RouterLinkActive, RouterLink } from '@angular/router';
import { NewsBox } from './news-box/news-box';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-news-section',
  standalone: true,
  imports: [CommonModule, RouterLink, NewsBox],
  templateUrl: './news-section.html',
  styleUrls: ['./news-section.css'],
})
export class NewsSection {}
