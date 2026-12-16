/** Data to hire an employee (backend `HireEmployeeResource`). The DNI has exactly 8 digits. */
export interface HireEmployeeCommand {
  fullName: string;
  dni: string;
  position: string;
  monthlySalary: number;
  currency: string;
  hiredOn: string;
}

/**
 * What can change after hiring (backend `UpdateEmployeeResource`): name, position and salary. The DNI and the hiring
 * date never change.
 */
export interface UpdateEmployeeCommand {
  fullName: string;
  position: string;
  monthlySalary: number;
  currency: string;
}
