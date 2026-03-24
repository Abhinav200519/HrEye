import { CheckCircle2, AlertTriangle, AlertCircle, BarChart3 } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { RiskSummary } from "@/types/employee";

interface RiskSummaryCardsProps {
  summary: RiskSummary;
}

const RiskSummaryCards = ({ summary }: RiskSummaryCardsProps) => {
  const cards = [
    {
      title: "Low Risk",
      value: summary.lowRisk,
      description: "Likely to stay (0-30)",
      icon: CheckCircle2,
      bgColor: "bg-risk-low-bg",
      iconColor: "text-risk-low",
      valueColor: "text-risk-low",
    },
    {
      title: "Medium Risk",
      value: summary.mediumRisk,
      description: "Uncertain (30-70)",
      icon: AlertTriangle,
      bgColor: "bg-risk-medium-bg",
      iconColor: "text-risk-medium",
      valueColor: "text-risk-medium",
    },
    {
      title: "High Risk",
      value: summary.highRisk,
      description: "Likely to leave (70-100)",
      icon: AlertCircle,
      bgColor: "bg-risk-high-bg",
      iconColor: "text-risk-high",
      valueColor: "text-risk-high",
    },
    {
      title: "Average Score",
      value: summary.averageScore.toFixed(1),
      description: "Overall risk level",
      icon: BarChart3,
      bgColor: "bg-muted",
      iconColor: "text-foreground",
      valueColor: "text-foreground",
    },
  ];

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
      {cards.map((card, index) => (
        <Card 
          key={card.title} 
          className="animate-fade-in"
          style={{ animationDelay: `${index * 100}ms` }}
        >
          <CardContent className="p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-muted-foreground font-medium">
                  {card.title}
                </p>
                <p className={`text-3xl font-bold mt-1 ${card.valueColor}`}>
                  {card.value}
                </p>
                <p className="text-xs text-muted-foreground mt-1">
                  {card.description}
                </p>
              </div>
              <div className={`w-10 h-10 rounded-lg ${card.bgColor} flex items-center justify-center`}>
                <card.icon className={`w-5 h-5 ${card.iconColor}`} />
              </div>
            </div>
          </CardContent>
        </Card>
      ))}
    </div>
  );
};

export default RiskSummaryCards;
