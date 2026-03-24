import { useState } from "react";
import { Sparkles, Loader2, Server, AlertCircle } from "lucide-react";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Employee, EmployeePrediction } from "@/types/employee";
import { predictFromJSON, toPredictions, checkHealth } from "@/lib/api";
import { predictWithGemini } from "@/lib/gemini";
import { useToast } from "@/hooks/use-toast";

interface PredictionControlsProps {
  employees: Employee[];
  onPredictionsComplete: (predictions: EmployeePrediction[]) => void;
}

const PredictionControls = ({ employees, onPredictionsComplete }: PredictionControlsProps) => {
  const [isLoading, setIsLoading] = useState(false);
  const [useBackend, setUseBackend] = useState(true);
  const [backendAvailable, setBackendAvailable] = useState<boolean | null>(null);
  const { toast } = useToast();

  const checkBackendHealth = async () => {
    try {
      const health = await checkHealth();
      setBackendAvailable(health.model_loaded);
      return health.model_loaded;
    } catch {
      setBackendAvailable(false);
      return false;
    }
  };

  const runPredictions = async () => {
    setIsLoading(true);
    try {
      if (useBackend) {
        // Try backend first
        const isAvailable = await checkBackendHealth();
        if (isAvailable) {
          const response = await predictFromJSON(employees);
          const predictions = toPredictions(response, employees);
          onPredictionsComplete(predictions);
          toast({
            title: "Analysis complete",
            description: `ML model predictions generated for ${response.total_employees} employees`,
          });
        } else {
          // Fallback to Gemini
          toast({
            title: "Backend unavailable",
            description: "Falling back to Gemini AI predictions",
            variant: "destructive",
          });
          const predictions = await predictWithGemini(employees);
          onPredictionsComplete(predictions);
        }
      } else {
        // Use Gemini directly
        const predictions = await predictWithGemini(employees);
        onPredictionsComplete(predictions);
      }
    } catch (error: any) {
      toast({
        title: "Prediction failed",
        description: error.message || "Failed to get predictions.",
        variant: "destructive",
      });
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Card className="animate-fade-in">
      <CardHeader>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <CardTitle className="text-lg font-semibold">Run Attrition Analysis</CardTitle>
            <p className="text-sm text-muted-foreground mt-1">
              {employees.length} employees ready for analysis
            </p>
          </div>
          <Button onClick={runPredictions} disabled={isLoading || employees.length === 0} className="gap-2">
            {isLoading ? (
              <><Loader2 className="w-4 h-4 animate-spin" />Analyzing...</>
            ) : (
              <><Sparkles className="w-4 h-4" />Predict Attrition Risk</>
            )}
          </Button>
        </div>
      </CardHeader>
    </Card>
  );
};

export default PredictionControls;
