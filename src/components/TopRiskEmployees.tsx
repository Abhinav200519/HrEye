import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { EmployeePrediction } from "@/types/employee";

interface TopRiskEmployeesProps {
  predictions: EmployeePrediction[];
}

const RiskBadge = ({ category, label }: { category: string; label: string }) => {
  const badgeClasses = {
    low: "risk-badge-low",
    medium: "risk-badge-medium",
    high: "risk-badge-high",
  };
  return <span className={badgeClasses[category as keyof typeof badgeClasses]}>{label}</span>;
};

const TopRiskEmployees = ({ predictions }: TopRiskEmployeesProps) => {
  const topTen = predictions.slice(0, 10);

  return (
    <Card className="animate-fade-in">
      <CardHeader>
        <CardTitle className="text-lg font-semibold">Top 10 Highest Risk Employees</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="border rounded-lg overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead className="font-semibold">RANK</TableHead>
                <TableHead className="font-semibold">EMP ID</TableHead>
                <TableHead className="font-semibold">DEPARTMENT</TableHead>
                <TableHead className="font-semibold">RISK SCORE</TableHead>
                <TableHead className="font-semibold">CATEGORY</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {topTen.map((employee, index) => (
                <TableRow key={employee.employeeId} className="animate-slide-in" style={{ animationDelay: `${index * 50}ms` }}>
                  <TableCell className="font-semibold text-muted-foreground">#{index + 1}</TableCell>
                  <TableCell className="text-primary font-medium">{employee.employeeId}</TableCell>
                  <TableCell>{employee.department}</TableCell>
                  <TableCell className="font-bold">{employee.riskScore}</TableCell>
                  <TableCell><RiskBadge category={employee.category} label={employee.categoryLabel} /></TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
};

export default TopRiskEmployees;
