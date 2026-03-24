import { useState, useEffect } from "react";
import { EmployeePrediction } from "@/types/employee";
import { TrendingUp, TrendingDown, Minus, Lightbulb, Sparkles, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getExplanation, ExplanationResponse } from "@/lib/api";

interface RiskExplanationProps {
  employee: EmployeePrediction;
}

interface RiskFactor {
  label: string;
  impact: "high" | "medium" | "low" | "positive";
  contribution: string;
  explanation: string;
}

const getRiskFactors = (emp: EmployeePrediction): RiskFactor[] => {
  const factors: RiskFactor[] = [];

  // Age
  if (emp.age < 30) factors.push({ label: "Age", impact: "medium", contribution: "+15", explanation: `At ${emp.age}, younger employees tend to explore more opportunities.` });
  else if (emp.age > 50) factors.push({ label: "Age", impact: "positive", contribution: "-10", explanation: `At ${emp.age}, seasoned employees tend to be more stable.` });
  else factors.push({ label: "Age", impact: "low", contribution: "0", explanation: `At ${emp.age}, mid-career with average retention.` });

  // Tenure
  if (emp.yearsAtCompany < 2) factors.push({ label: "Tenure", impact: "high", contribution: "+20", explanation: `Only ${emp.yearsAtCompany} year(s) — new hires are more likely to leave.` });
  else if (emp.yearsAtCompany > 10) factors.push({ label: "Tenure", impact: "positive", contribution: "-25", explanation: `${emp.yearsAtCompany} years of loyalty indicates strong retention.` });
  else if (emp.yearsAtCompany > 5) factors.push({ label: "Tenure", impact: "positive", contribution: "-15", explanation: `${emp.yearsAtCompany} years shows solid commitment.` });
  else factors.push({ label: "Tenure", impact: "low", contribution: "0", explanation: `${emp.yearsAtCompany} years — average tenure with neutral impact.` });

  // Job Satisfaction
  if (emp.jobSatisfaction <= 2) factors.push({ label: "Job Satisfaction", impact: "high", contribution: "+20", explanation: `Level ${emp.jobSatisfaction}/4 — low satisfaction correlates with turnover.` });
  else if (emp.jobSatisfaction >= 4) factors.push({ label: "Job Satisfaction", impact: "positive", contribution: "-15", explanation: `Level ${emp.jobSatisfaction}/4 — highly satisfied, less likely to leave.` });
  else factors.push({ label: "Job Satisfaction", impact: "low", contribution: "0", explanation: `Level ${emp.jobSatisfaction}/4 — moderate satisfaction.` });

  // Work-Life Balance
  if (emp.workLifeBalance <= 2) factors.push({ label: "Work-Life Balance", impact: "medium", contribution: "+15", explanation: `Score ${emp.workLifeBalance}/4 — poor balance increases burnout risk.` });
  else if (emp.workLifeBalance >= 4) factors.push({ label: "Work-Life Balance", impact: "positive", contribution: "-10", explanation: `Score ${emp.workLifeBalance}/4 — healthy balance supports retention.` });
  else factors.push({ label: "Work-Life Balance", impact: "low", contribution: "0", explanation: `Score ${emp.workLifeBalance}/4 — average with neutral impact.` });

  // Overtime
  if (emp.overTime?.toLowerCase() === "yes") factors.push({ label: "Overtime", impact: "medium", contribution: "+10", explanation: "Regular overtime increases workload stress and attrition risk." });
  else factors.push({ label: "Overtime", impact: "positive", contribution: "0", explanation: "No overtime — normal workload reduces burnout risk." });

  // Distance from Home
  if (emp.distanceFromHome > 20) factors.push({ label: "Distance", impact: "medium", contribution: "+10", explanation: `${emp.distanceFromHome} km commute — long distance increases attrition risk.` });
  else factors.push({ label: "Distance", impact: "low", contribution: "0", explanation: `${emp.distanceFromHome} km commute — manageable distance.` });

  // Environment Satisfaction
  if (emp.environmentSatisfaction <= 2) factors.push({ label: "Environment", impact: "high", contribution: "+15", explanation: `Environment satisfaction ${emp.environmentSatisfaction}/4 — poor environment drives turnover.` });
  else factors.push({ label: "Environment", impact: "positive", contribution: "-5", explanation: `Environment satisfaction ${emp.environmentSatisfaction}/4 — satisfactory workplace.` });

  // Promotion
  if (emp.yearsSinceLastPromotion > 5) factors.push({ label: "Promotion Gap", impact: "high", contribution: "+15", explanation: `${emp.yearsSinceLastPromotion} years since last promotion — stagnation risk.` });
  else factors.push({ label: "Promotion Gap", impact: "low", contribution: "0", explanation: `${emp.yearsSinceLastPromotion} years since promotion — reasonable timeline.` });

  return factors;
};

const getRecommendation = (category: string): { text: string; color: string } => {
  switch (category) {
    case "high": return { text: "Immediate intervention recommended: Schedule a 1-on-1, review compensation, and explore growth opportunities.", color: "text-risk-high" };
    case "medium": return { text: "Monitor closely: Schedule regular check-ins, gather feedback, and address concerns proactively.", color: "text-risk-medium" };
    default: return { text: "Maintain engagement: Continue current support and recognize contributions to sustain retention.", color: "text-risk-low" };
  }
};

const impactStyles: Record<string, { bg: string; text: string; label: string }> = {
  high: { bg: "bg-risk-high-bg", text: "text-risk-high", label: "High Impact" },
  medium: { bg: "bg-risk-medium-bg", text: "text-risk-medium", label: "Medium Impact" },
  low: { bg: "bg-muted", text: "text-muted-foreground", label: "Low Impact" },
  positive: { bg: "bg-risk-low-bg", text: "text-risk-low", label: "Positive" },
};

const RiskExplanation = ({ employee }: RiskExplanationProps) => {
  const factors = getRiskFactors(employee);
  const recommendation = getRecommendation(employee.category);
  const [aiExplanation, setAiExplanation] = useState<ExplanationResponse | null>(null);
  const [isLoadingAI, setIsLoadingAI] = useState(false);
  const [aiError, setAiError] = useState<string | null>(null);

  // Use cached explanation if available
  useEffect(() => {
    if (employee.explanation && employee.recommendations) {
      setAiExplanation({
        employee_id: employee.employeeId,
        explanation: employee.explanation,
        recommendations: employee.recommendations,
      });
    }
  }, [employee]);

  const fetchAIExplanation = async () => {
    setIsLoadingAI(true);
    setAiError(null);
    try {
      const riskLevel = employee.category === "low" ? "Low" : employee.category === "medium" ? "Medium" : "High";
      const response = await getExplanation({
        employee_id: employee.employeeId,
        risk_score: employee.riskScore,
        risk_level: riskLevel,
        factors: {
          age: employee.age,
          tenure: employee.yearsAtCompany,
          job_satisfaction: employee.jobSatisfaction,
          work_life_balance: employee.workLifeBalance,
          overtime: employee.overTime,
          income: employee.monthlyIncome,
          environment_satisfaction: employee.environmentSatisfaction,
          distance_from_home: employee.distanceFromHome,
          years_since_last_promotion: employee.yearsSinceLastPromotion,
          num_companies_worked: employee.numCompaniesWorked,
        },
      });
      setAiExplanation(response);
    } catch (error: any) {
      setAiError(error.message || "Failed to get AI explanation");
    } finally {
      setIsLoadingAI(false);
    }
  };

  return (
    <div className="px-6 py-4 bg-muted/30 border-t border-border space-y-4">
      <div className="flex flex-wrap gap-4 text-sm">
        <span className="text-muted-foreground"><strong className="text-foreground">ID:</strong> {employee.employeeId}</span>
        <span className="text-muted-foreground"><strong className="text-foreground">Age:</strong> {employee.age}</span>
        <span className="text-muted-foreground"><strong className="text-foreground">Department:</strong> {employee.department}</span>
        <span className="text-muted-foreground"><strong className="text-foreground">Tenure:</strong> {employee.yearsAtCompany} yr(s)</span>
        <span className="text-muted-foreground"><strong className="text-foreground">Income:</strong> ₹{employee.monthlyIncome.toLocaleString()}/mo</span>
        <span className="text-muted-foreground"><strong className="text-foreground">Gender:</strong> {employee.gender}</span>
      </div>

      <div>
        <h4 className="text-sm font-semibold text-foreground mb-2">Risk Factor Analysis</h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
          {factors.map((factor) => {
            const style = impactStyles[factor.impact];
            return (
              <div key={factor.label} className={`${style.bg} rounded-lg p-3 flex flex-col gap-1`}>
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-foreground">{factor.label}</span>
                  <div className="flex items-center gap-1">
                    {factor.impact === "positive" ? <TrendingDown className="w-3 h-3 text-risk-low" /> : factor.impact === "high" || factor.impact === "medium" ? <TrendingUp className="w-3 h-3 text-risk-high" /> : <Minus className="w-3 h-3 text-muted-foreground" />}
                    <span className={`text-xs font-bold ${style.text}`}>{factor.contribution}</span>
                  </div>
                </div>
                <span className={`text-[10px] font-medium ${style.text}`}>{style.label}</span>
                <p className="text-xs text-muted-foreground leading-relaxed">{factor.explanation}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* AI Explanation Section */}
      <div className="space-y-2">
        {!aiExplanation && !isLoadingAI && (
          <Button
            variant="outline"
            size="sm"
            onClick={fetchAIExplanation}
            className="gap-2"
          >
            <Sparkles className="w-3 h-3" />
            Get AI Insights
          </Button>
        )}

        {isLoadingAI && (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <Loader2 className="w-4 h-4 animate-spin" />
            Generating AI insights...
          </div>
        )}

        {aiError && (
          <div className="text-sm text-risk-high">
            {aiError}
            <Button variant="link" size="sm" onClick={fetchAIExplanation} className="ml-2 h-auto p-0">
              Retry
            </Button>
          </div>
        )}

        {aiExplanation && (
          <div className="bg-gradient-to-r from-primary/5 to-primary/10 rounded-lg p-4 border border-primary/20 space-y-3">
            <div className="flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-primary" />
              <span className="text-sm font-semibold text-foreground">AI Analysis</span>
            </div>
            <p className="text-sm text-foreground leading-relaxed">{aiExplanation.explanation}</p>

            {aiExplanation.recommendations && aiExplanation.recommendations.length > 0 && (
              <div className="space-y-1">
                <span className="text-xs font-semibold text-muted-foreground">Recommended Actions:</span>
                <ul className="space-y-1">
                  {aiExplanation.recommendations.map((rec, idx) => (
                    <li key={idx} className="text-xs text-muted-foreground flex items-start gap-2">
                      <span className="text-primary mt-0.5">•</span>
                      {rec}
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>

      <div className="flex items-start gap-2 bg-card rounded-lg p-3 border border-border">
        <Lightbulb className={`w-4 h-4 mt-0.5 flex-shrink-0 ${recommendation.color}`} />
        <div>
          <span className="text-xs font-semibold text-foreground">Recommendation</span>
          <p className="text-xs text-muted-foreground mt-0.5">{recommendation.text}</p>
        </div>
      </div>
    </div>
  );
};

export default RiskExplanation;
