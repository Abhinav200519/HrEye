import { useCallback, useState } from "react";
import { Upload, AlertCircle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Employee } from "@/types/employee";
import * as XLSX from "xlsx";

interface FileUploadProps {
  onDataLoaded: (data: Employee[]) => void;
}

const COLUMNS = [
  "employeeid", "age", "gender", "maritalstatus", "department",
  "joblevel", "monthlyincome", "overtime", "distancefromhome",
  "environmentsatisfaction", "jobsatisfaction", "worklifebalance",
  "numcompaniesworked", "percentsalaryhike", "performancerating",
  "trainingtimeslastyear", "yearsatcompany", "yearsincurrentrole",
  "yearssincelastpromotion", "yearswithcurrmanager",
];

const FileUpload = ({ onDataLoaded }: FileUploadProps) => {
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [previewData, setPreviewData] = useState<Employee[]>([]);

  const normalizeColumnName = (col: string): string =>
    col.toLowerCase().replace(/[_\s]/g, "");

  const parseFile = async (file: File) => {
    setError(null);
    try {
      const data = await file.arrayBuffer();
      const workbook = XLSX.read(data);
      const worksheet = workbook.Sheets[workbook.SheetNames[0]];
      const jsonData = XLSX.utils.sheet_to_json(worksheet);

      if (jsonData.length === 0) {
        setError("The file appears to be empty.");
        return;
      }

      const firstRow = jsonData[0] as Record<string, unknown>;
      const columns = Object.keys(firstRow).map(normalizeColumnName);
      const missingColumns = COLUMNS.filter((col) => !columns.includes(col));

      if (missingColumns.length > 0) {
        setError(`Missing columns: ${missingColumns.join(", ")}`);
        return;
      }

      const employees: Employee[] = jsonData.map((row: any, index: number) => {
        const n: Record<string, unknown> = {};
        Object.keys(row).forEach((key) => { n[normalizeColumnName(key)] = row[key]; });

        return {
          employeeId: Number(n.employeeid) || index + 1,
          age: Number(n.age) || 30,
          gender: String(n.gender || ""),
          maritalStatus: String(n.maritalstatus || ""),
          department: String(n.department || "Unknown"),
          jobLevel: Number(n.joblevel) || 1,
          monthlyIncome: Number(n.monthlyincome) || 0,
          overTime: String(n.overtime || "No"),
          distanceFromHome: Number(n.distancefromhome) || 0,
          environmentSatisfaction: Number(n.environmentsatisfaction) || 3,
          jobSatisfaction: Number(n.jobsatisfaction) || 3,
          workLifeBalance: Number(n.worklifebalance) || 3,
          numCompaniesWorked: Number(n.numcompaniesworked) || 0,
          percentSalaryHike: Number(n.percentsalaryhike) || 0,
          performanceRating: Number(n.performancerating) || 3,
          trainingTimesLastYear: Number(n.trainingtimeslastyear) || 0,
          yearsAtCompany: Number(n.yearsatcompany) || 0,
          yearsInCurrentRole: Number(n.yearsincurrentrole) || 0,
          yearsSinceLastPromotion: Number(n.yearssincelastpromotion) || 0,
          yearsWithCurrManager: Number(n.yearswithcurrmanager) || 0,
        };
      });

      setPreviewData(employees.slice(0, 5));
      onDataLoaded(employees);
    } catch {
      setError("Failed to parse the file. Please ensure it's a valid Excel or CSV file.");
    }
  };

  const handleDrop = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) parseFile(file);
  }, []);

  const handleFileInput = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) parseFile(file);
  }, []);

  return (
    <Card className="animate-fade-in">
      <CardHeader>
        <CardTitle className="text-lg font-semibold">Upload Employee Data</CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        <div
          onDrop={handleDrop}
          onDragOver={(e) => { e.preventDefault(); setIsDragging(true); }}
          onDragLeave={() => setIsDragging(false)}
          className={`border-2 border-dashed rounded-lg p-8 text-center cursor-pointer transition-all duration-200 ${
            isDragging ? "border-primary bg-accent" : "border-border hover:border-primary/50 hover:bg-accent/50"
          }`}
        >
          <input type="file" accept=".xlsx,.xls,.csv" onChange={handleFileInput} className="hidden" id="file-upload" />
          <label htmlFor="file-upload" className="cursor-pointer">
            <div className="flex flex-col items-center gap-3">
              <div className="w-12 h-12 bg-accent rounded-full flex items-center justify-center">
                <Upload className="w-6 h-6 text-primary" />
              </div>
              <div>
                <p className="text-foreground font-medium">Click to upload or drag and drop</p>
                <p className="text-sm text-muted-foreground mt-1">Excel (.xlsx) or CSV files only</p>
              </div>
            </div>
          </label>
        </div>

        {error && (
          <div className="flex items-start gap-2 p-4 bg-risk-high-bg rounded-lg text-risk-high">
            <AlertCircle className="w-5 h-5 mt-0.5 flex-shrink-0" />
            <p className="text-sm">{error}</p>
          </div>
        )}

        {previewData.length > 0 && (
          <div className="space-y-3">
            <h3 className="font-semibold text-foreground">Data Preview (first 5 rows)</h3>
            <div className="border rounded-lg overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow className="bg-muted/50">
                    <TableHead className="font-semibold">EMP ID</TableHead>
                    <TableHead className="font-semibold">AGE</TableHead>
                    <TableHead className="font-semibold">GENDER</TableHead>
                    <TableHead className="font-semibold">DEPT</TableHead>
                    <TableHead className="font-semibold">JOB LVL</TableHead>
                    <TableHead className="font-semibold">INCOME</TableHead>
                    <TableHead className="font-semibold">OT</TableHead>
                    <TableHead className="font-semibold">YEARS</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {previewData.map((emp) => (
                    <TableRow key={emp.employeeId}>
                      <TableCell className="text-primary font-medium">{emp.employeeId}</TableCell>
                      <TableCell>{emp.age}</TableCell>
                      <TableCell>{emp.gender}</TableCell>
                      <TableCell className="text-primary">{emp.department}</TableCell>
                      <TableCell>{emp.jobLevel}</TableCell>
                      <TableCell>₹{emp.monthlyIncome.toLocaleString()}</TableCell>
                      <TableCell>{emp.overTime}</TableCell>
                      <TableCell>{emp.yearsAtCompany}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default FileUpload;
