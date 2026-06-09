import { Injectable } from '@angular/core';

export interface ParsedStudent {
  studentIdCode: string;
  name: string;
  email: string;
  contact: string;
  batch: string;
}

export interface ParsedHoliday {
  date: string;
  name: string;
}

@Injectable({
  providedIn: 'root'
})
export class CsvParserService {

  parseRoster(fileContent: string): ParsedStudent[] {
    const lines = fileContent.split(/\r?\n/);
    if (lines.length === 0 || !lines[0].trim()) {
      throw new Error('CSV file is empty.');
    }

    const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
    
    // Find column indexes based on header strings
    const enrollIdx = headers.indexOf('enrollment_number');
    const nameIdx = headers.indexOf('name');
    const emailIdx = headers.indexOf('email');
    const contactIdx = headers.indexOf('contact');
    const batchIdx = headers.indexOf('batch');

    if (enrollIdx === -1 || nameIdx === -1 || emailIdx === -1 || contactIdx === -1 || batchIdx === -1) {
      throw new Error('CSV headers must include "Enrollment_number", "name", "email", "Contact", and "Batch".');
    }

    const students: ParsedStudent[] = [];
    const enrollments = new Set<string>();

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    const contactRegex = /^\+?[0-9]{10,13}$/;
    const batchRegex = /^[a-zA-Z0-9]+$/;

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      const columns = line.split(',').map(c => c.trim());
      if (columns.length < 5) {
        throw new Error(`Row ${i + 1}: Must contain all 5 columns (Enrollment_number, name, email, Contact, Batch).`);
      }

      const enrollmentNumber = columns[enrollIdx];
      const name = columns[nameIdx];
      const email = columns[emailIdx];
      const contact = columns[contactIdx];
      const batch = columns[batchIdx];

      // Validation
      if (!/^\d{12}$/.test(enrollmentNumber)) {
        throw new Error(`Row ${i + 1}: Enrollment_number "${enrollmentNumber}" must be a 12-digit numeric code.`);
      }
      if (enrollments.has(enrollmentNumber)) {
        throw new Error(`Row ${i + 1}: Duplicate Enrollment_number "${enrollmentNumber}" found.`);
      }
      if (!name) {
        throw new Error(`Row ${i + 1}: Name cannot be empty.`);
      }
      if (!emailRegex.test(email)) {
        throw new Error(`Row ${i + 1}: Email "${email}" must be in a valid format.`);
      }
      if (!contactRegex.test(contact)) {
        throw new Error(`Row ${i + 1}: Contact "${contact}" must be a valid mobile number (10-13 digits).`);
      }
      if (!batchRegex.test(batch)) {
        throw new Error(`Row ${i + 1}: Batch "${batch}" must be an alphanumeric code.`);
      }

      enrollments.add(enrollmentNumber);
      students.push({
        studentIdCode: enrollmentNumber,
        name,
        email,
        contact,
        batch
      });
    }

    if (students.length === 0) {
      throw new Error('No valid student rows found in the CSV file.');
    }

    return students;
  }

  parseHolidays(fileContent: string): ParsedHoliday[] {
    const lines = fileContent.split(/\r?\n/);
    if (lines.length === 0 || !lines[0].trim()) {
      throw new Error('CSV file is empty.');
    }

    const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
    const dateIdx = headers.indexOf('date');
    const nameIdx = headers.indexOf('name');

    if (dateIdx === -1 || nameIdx === -1) {
      throw new Error('CSV headers must include "Date" and "name".');
    }

    const holidays: ParsedHoliday[] = [];

    for (let i = 1; i < lines.length; i++) {
      const line = lines[i].trim();
      if (!line) continue;

      const columns = line.split(',').map(c => c.trim());
      if (columns.length < 2) {
        throw new Error(`Row ${i + 1}: Must contain both Date and name.`);
      }

      const dateStr = columns[dateIdx];
      const name = columns[nameIdx];

      if (!dateStr || isNaN(Date.parse(dateStr))) {
        throw new Error(`Row ${i + 1}: Date "${dateStr}" must be a valid date format.`);
      }
      if (!name) {
        throw new Error(`Row ${i + 1}: Name cannot be empty.`);
      }

      // Standardize date format to YYYY-MM-DD
      const dateObj = new Date(dateStr);
      const formattedDate = dateObj.toISOString().split('T')[0];

      holidays.push({
        date: formattedDate,
        name
      });
    }

    if (holidays.length === 0) {
      throw new Error('No valid holiday rows found in the CSV file.');
    }

    return holidays;
  }
}
export default CsvParserService;
