import { ComponentFixture, TestBed } from '@angular/core/testing';
import { HttpClientTestingModule } from '@angular/common/http/testing';
import { ToastrModule } from 'ngx-toastr';
import { RoleDrawerComponent } from './role-drawer.component';

describe('RoleDrawerComponent', () => {
  let component: RoleDrawerComponent;
  let fixture: ComponentFixture<RoleDrawerComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RoleDrawerComponent, HttpClientTestingModule, ToastrModule.forRoot()]
    }).compileComponents();

    fixture = TestBed.createComponent(RoleDrawerComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
