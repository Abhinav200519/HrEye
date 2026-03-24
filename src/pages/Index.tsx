import { useState, useMemo } from "react";
import Header from "@/components/Header";
import FileUpload from "@/components/FileUpload";
import PredictionControls from "@/components/PredictionControls";
import RiskSummaryCards from "@/components/RiskSummaryCards";
import RiskDistributionChart from "@/components/RiskDistributionChart";
import DepartmentRiskChart from "@/components/DepartmentRiskChart";
import TopRiskEmployees from "@/components/TopRiskEmployees";
import AllEmployeesTable from "@/components/AllEmployeesTable";
import { Employee, EmployeePrediction, RiskSummary, DepartmentRisk } from "@/types/employee";
import { useToast } from "@/hooks/use-toast";

const Index = () => {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [predictions, setPredictions] = useState<EmployeePrediction[]>([]);
  const { toast } = useToast();

  const handleDataLoaded = (data: Employee[]) => {
    setEmployees(data);
    setPredictions([]);
    toast({ title: "Data loaded successfully", description: `${data.length} employees ready for analysis` });
  };

  const handlePredictionsComplete = (results: EmployeePrediction[]) => {
    setPredictions(results);
    toast({ title: "Analysis complete", description: `Risk predictions generated for ${results.length} employees` });
  };

  const riskSummary: RiskSummary = useMemo(() => {
    if (predictions.length === 0) return { lowRisk: 0, mediumRisk: 0, highRisk: 0, averageScore: 0 };
    return {
      lowRisk: predictions.filter((p) => p.category === "low").length,
      mediumRisk: predictions.filter((p) => p.category === "medium").length,
      highRisk: predictions.filter((p) => p.category === "high").length,
      averageScore: predictions.reduce((sum, p) => sum + p.riskScore, 0) / predictions.length,
    };
  }, [predictions]);

  const departmentData: DepartmentRisk[] = useMemo(() => {
    if (predictions.length === 0) return [];
    const deptMap = new Map<string, number[]>();
    predictions.forEach((p) => {
      const scores = deptMap.get(p.department) || [];
      scores.push(p.riskScore);
      deptMap.set(p.department, scores);
    });
    return Array.from(deptMap.entries()).map(([department, scores]) => ({
      department,
      averageScore: scores.reduce((a, b) => a + b, 0) / scores.length,
    }));
  }, [predictions]);

  const handleExport = () => {
    if (predictions.length === 0) return;
    const csvContent = [
      ["EmployeeID", "Age", "Gender", "Department", "JobLevel", "MonthlyIncome", "YearsAtCompany", "RiskScore", "Category"].join(","),
      ...predictions.map((p) =>
        [p.employeeId, p.age, p.gender, p.department, p.jobLevel, p.monthlyIncome, p.yearsAtCompany, p.riskScore, p.categoryLabel].join(",")
      ),
    ].join("\n");

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "attrition_predictions.csv";
    a.click();
    URL.revokeObjectURL(url);
    toast({ title: "Export successful", description: "Results downloaded as CSV file" });
  };

  return (
    <div className="min-h-screen bg-background">
      <Header onExport={handleExport} hasResults={predictions.length > 0} />
      <main className="max-w-7xl mx-auto px-6 py-8 space-y-6">
        <FileUpload onDataLoaded={handleDataLoaded} />
        {employees.length > 0 && (
          <PredictionControls employees={employees} onPredictionsComplete={handlePredictionsComplete} />
        )}
        {predictions.length > 0 && (
          <>
            <RiskSummaryCards summary={riskSummary} />
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <RiskDistributionChart summary={riskSummary} total={predictions.length} />
              <DepartmentRiskChart departmentData={departmentData} />
            </div>
            <TopRiskEmployees predictions={predictions} />
            <AllEmployeesTable predictions={predictions} />
          </>
        )}
      </main>
    </div>
  );
};

export default Index;
