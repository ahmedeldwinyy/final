import { Component, AfterViewInit, ElementRef, QueryList, ViewChildren } from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-programs',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './programs.html',
  styleUrls: ['./programs.css']
})
export class Programs implements AfterViewInit {
  @ViewChildren('revealBlock') revealElements!: QueryList<ElementRef>;

  ngAfterViewInit() {
    const observer = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-revealed');
        }
      });
    }, { threshold: 0.1 }); // الرقم ده (0.1) معناه إن العنصر هيظهر لما 10% منه بس يدخل الشاشة

    // تأخير بسيط لضمان تحميل العناصر
    setTimeout(() => {
      this.revealElements.forEach(el => observer.observe(el.nativeElement));
    }, 100);
  }
}
