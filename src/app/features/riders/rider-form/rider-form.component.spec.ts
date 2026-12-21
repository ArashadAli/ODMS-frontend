import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { RouterTestingModule } from '@angular/router/testing';
import { RiderFormComponent } from './rider-form.component';

describe('RiderFormComponent', () => {
  let component: RiderFormComponent;
  let fixture: ComponentFixture<RiderFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RiderFormComponent, HttpClientTestingModule, RouterTestingModule]
    }).compileComponents();

    fixture = TestBed.createComponent(RiderFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
