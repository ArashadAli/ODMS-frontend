import { CommonModule } from '@angular/common';
import { Component, EventEmitter, Input, Output } from '@angular/core';
import { LucideAngularModule } from 'lucide-angular';
import { SortState } from '../../utils/sort.utils';

@Component({
  selector: 'app-sort-header',
  standalone: true,
  imports: [CommonModule, LucideAngularModule],
  templateUrl: './sort-header.component.html'
})
export class SortHeaderComponent {
  @Input() label = '';
  @Input() field = '';
  @Input() sort!: SortState;
  @Output() sortChange = new EventEmitter<string>();

  get isActive(): boolean {
    return this.sort?.field === this.field;
  }
}
