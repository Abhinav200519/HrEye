import { useState, useMemo } from "react";
import { Search, ArrowUpDown, ChevronRight, ChevronDown } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { EmployeePrediction } from "@/types/employee";
import RiskExplanation from "@/components/RiskExplanation";

interface AllEmployeesTableProps {
  predictions: EmployeePrediction[];
}

type SortField = "employeeId" | "department" | "yearsAtCompany" | "riskScore";
type SortDirection = "asc" | "desc";

const RiskBadge = ({ category, label }: { category: string; label: string }) => {
  const badgeClasses = {
    low: "risk-badge-low",
    medium: "risk-badge-medium",
    high: "risk-badge-high",
  };
  return <span className={badgeClasses[category as keyof typeof badgeClasses]}>{label}</span>;
};

const AllEmployeesTable = ({ predictions }: AllEmployeesTableProps) => {
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");
  const [sortField, setSortField] = useState<SortField>("riskScore");
  const [sortDirection, setSortDirection] = useState<SortDirection>("desc");
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortDirection(sortDirection === "asc" ? "desc" : "asc");
    } else {
      setSortField(field);
      setSortDirection("desc");
    }
  };

  const toggleExpanded = (id: number) => {
    setExpandedId((prev) => (prev === id ? null : id));
  };

  const filteredAndSortedData = useMemo(() => {
    let result = [...predictions];
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      result = result.filter(
        (emp) =>
          emp.department.toLowerCase().includes(term) ||
          emp.employeeId.toString().includes(term)
      );
    }
    if (categoryFilter !== "all") {
      result = result.filter((emp) => emp.category === categoryFilter);
    }
    result.sort((a, b) => {
      let comparison = 0;
      switch (sortField) {
        case "employeeId": comparison = a.employeeId - b.employeeId; break;
        case "department": comparison = a.department.localeCompare(b.department); break;
        case "yearsAtCompany": comparison = a.yearsAtCompany - b.yearsAtCompany; break;
        case "riskScore": comparison = a.riskScore - b.riskScore; break;
      }
      return sortDirection === "asc" ? comparison : -comparison;
    });
    return result;
  }, [predictions, searchTerm, categoryFilter, sortField, sortDirection]);

  const SortableHeader = ({ field, children }: { field: SortField; children: React.ReactNode }) => (
    <TableHead className="font-semibold cursor-pointer hover:bg-muted/80 transition-colors" onClick={() => handleSort(field)}>
      <div className="flex items-center gap-1">
        {children}
        <ArrowUpDown className={`w-4 h-4 ${sortField === field ? "text-primary" : "text-muted-foreground"}`} />
      </div>
    </TableHead>
  );

  return (
    <Card className="animate-fade-in">
      <CardHeader>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <CardTitle className="text-lg font-semibold">All Employee Predictions</CardTitle>
          <div className="flex items-center gap-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <Input placeholder="Search..." value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} className="pl-9 w-48" />
            </div>
            <Select value={categoryFilter} onValueChange={setCategoryFilter}>
              <SelectTrigger className="w-40"><SelectValue placeholder="All Categories" /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Categories</SelectItem>
                <SelectItem value="low">Low Risk</SelectItem>
                <SelectItem value="medium">Medium Risk</SelectItem>
                <SelectItem value="high">High Risk</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </CardHeader>
      <CardContent>
        <div className="border rounded-lg overflow-hidden">
          <Table>
            <TableHeader>
              <TableRow className="bg-muted/50">
                <TableHead className="w-10"></TableHead>
                <SortableHeader field="employeeId">EMP ID</SortableHeader>
                <SortableHeader field="department">DEPARTMENT</SortableHeader>
                <SortableHeader field="yearsAtCompany">YEARS</SortableHeader>
                <SortableHeader field="riskScore">RISK SCORE</SortableHeader>
                <TableHead className="font-semibold">CATEGORY</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredAndSortedData.map((employee, index) => (
                <>
                  <TableRow
                    key={employee.employeeId}
                    className="animate-fade-in cursor-pointer hover:bg-muted/50 transition-colors"
                    style={{ animationDelay: `${index * 20}ms` }}
                    onClick={() => toggleExpanded(employee.employeeId)}
                  >
                    <TableCell className="w-10 pr-0">
                      {expandedId === employee.employeeId ? (
                        <ChevronDown className="w-4 h-4 text-primary" />
                      ) : (
                        <ChevronRight className="w-4 h-4 text-muted-foreground" />
                      )}
                    </TableCell>
                    <TableCell className="text-primary font-medium">{employee.employeeId}</TableCell>
                    <TableCell className="text-primary">{employee.department}</TableCell>
                    <TableCell>{employee.yearsAtCompany}</TableCell>
                    <TableCell className="font-bold">{employee.riskScore}</TableCell>
                    <TableCell><RiskBadge category={employee.category} label={employee.categoryLabel} /></TableCell>
                  </TableRow>
                  {expandedId === employee.employeeId && (
                    <TableRow key={`${employee.employeeId}-detail`}>
                      <TableCell colSpan={6} className="p-0">
                        <RiskExplanation employee={employee} />
                      </TableCell>
                    </TableRow>
                  )}
                </>
              ))}
              {filteredAndSortedData.length === 0 && (
                <TableRow>
                  <TableCell colSpan={6} className="text-center py-8 text-muted-foreground">No employees found matching your criteria</TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </CardContent>
    </Card>
  );
};

export default AllEmployeesTable;
