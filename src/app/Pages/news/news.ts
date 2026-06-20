import { Component, AfterViewInit, ElementRef, QueryList, ViewChildren } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-news',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './news.html',
  styleUrls: ['./news.css']
})
export class News implements AfterViewInit {
  @ViewChildren('revealBlock') revealElements!: QueryList<ElementRef>;

  ngAfterViewInit() {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-revealed');
        }
      });
    }, { threshold: 0.1 });

    // تأخير بسيط لضمان تحميل العناصر بسلاسة
    setTimeout(() => {
      this.revealElements.forEach(el => observer.observe(el.nativeElement));
    }, 100);
  }
}
