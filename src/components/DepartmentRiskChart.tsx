import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Cell } from "recharts";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DepartmentRisk } from "@/types/employee";

interface DepartmentRiskChartProps {
  departmentData: DepartmentRisk[];
}

const getBarColor = (score: number): string => {
  if (score <= 30) return "hsl(142, 76%, 36%)";
  if (score <= 70) return "hsl(45, 93%, 47%)";
  return "hsl(0, 84%, 60%)";
};

const DepartmentRiskChart = ({ departmentData }: DepartmentRiskChartProps) => {
  const sortedData = [...departmentData].sort((a, b) => b.averageScore - a.averageScore);

  return (
    <Card className="animate-fade-in">
      <CardHeader>
        <CardTitle className="text-lg font-semibold">Department Risk Analysis</CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-4">
          {sortedData.map((dept, index) => (
            <div key={dept.department} className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium text-foreground">{dept.department}</span>
                <span className="text-muted-foreground">{dept.averageScore.toFixed(1)}</span>
              </div>
              <div className="h-2 bg-muted rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-500"
                  style={{
                    width: `${dept.averageScore}%`,
                    backgroundColor: getBarColor(dept.averageScore),
                    animationDelay: `${index * 100}ms`,
                  }}
                />
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

export default DepartmentRiskChart;
