import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';

@Injectable({
  providedIn: 'root'
})
export class ApiService {
  private http = inject(HttpClient);
  private apiUrl = 'http://localhost:3000/api';

  getAcademicTerms(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/terms`);
  }

  createAcademicTerm(name: string, holidays: any[]): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/terms`, { name, holidays });
  }

  getCourses(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/courses`);
  }

  createCourse(courseData: any): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/courses`, courseData);
  }

  getCourseDetail(courseId: string): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/courses/${courseId}/detail`);
  }

  recordSessionAttendance(courseId: string, date: string, sessionType: string, batch: string | null, records: any[]): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/courses/${courseId}/sessions`, { date, sessionType, batch, records });
  }

  updateRecord(courseId: string, sessionId: string, studentId: string, status: string): Observable<any> {
    return this.http.put<any>(`${this.apiUrl}/courses/${courseId}/records`, { sessionId, studentId, status });
  }

  deleteCourse(courseId: string): Observable<any> {
    return this.http.delete<any>(`${this.apiUrl}/courses/${courseId}`);
  }
}
export default ApiService;
