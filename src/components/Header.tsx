import { BarChart3, Download, FileDown } from "lucide-react";
import { Button } from "@/components/ui/button";

interface HeaderProps {
  onExport: () => void;
  hasResults: boolean;
}

const SAMPLE_CSV_CONTENT = [
  "EmployeeID,Age,Gender,MaritalStatus,Department,JobLevel,MonthlyIncome,OverTime,DistanceFromHome,EnvironmentSatisfaction,JobSatisfaction,WorkLifeBalance,NumCompaniesWorked,PercentSalaryHike,PerformanceRating,TrainingTimesLastYear,YearsAtCompany,YearsInCurrentRole,YearsSinceLastPromotion,YearsWithCurrManager",
  "1,28,Male,Single,Engineering,2,60000,Yes,5,3,2,3,3,12,3,2,3,2,1,2",
  "2,35,Female,Married,Sales,3,72000,No,10,4,4,4,2,15,4,3,7,5,2,5",
  "3,42,Male,Married,HR,4,85000,No,3,3,3,2,5,11,3,1,12,7,4,8",
].join("\n");

const handleDownloadSample = () => {
  const blob = new Blob([SAMPLE_CSV_CONTENT], { type: "text/csv" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "sample-employee-data.csv";
  a.click();
  URL.revokeObjectURL(url);
};

const Header = ({ onExport, hasResults }: HeaderProps) => {
  return (
    <header className="bg-card border-b border-border px-6 py-4">
      <div className="max-w-7xl mx-auto flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
            <BarChart3 className="w-5 h-5 text-primary-foreground" />
          </div>
          <h1 className="text-xl font-semibold text-foreground">HR Attrition Analysis Dashboard</h1>
        </div>
        <div className="flex items-center gap-2">
          <Button variant="secondary" onClick={handleDownloadSample} className="gap-2">
            <FileDown className="w-4 h-4" />Sample CSV
          </Button>
          {hasResults && (
            <Button onClick={onExport} className="gap-2">
              <Download className="w-4 h-4" />Export Results
            </Button>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
