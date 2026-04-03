import { useState } from 'react';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { GitBranch, Loader2 } from 'lucide-react';

const GITHUB_URL_RE = /^https?:\/\/github\.com\/[^/]+\/[^/]+/;

interface RepoAnalyzeInputProps {
  onAnalyze: (repoUrl: string) => void;
  isAnalyzing: boolean;
}

export function RepoAnalyzeInput({ onAnalyze, isAnalyzing }: RepoAnalyzeInputProps) {
  const [url, setUrl] = useState('');
  const [error, setError] = useState('');

  const validate = (value: string): boolean => {
    if (!value.trim()) {
      setError('Enter a GitHub repository URL');
      return false;
    }
    if (!GITHUB_URL_RE.test(value.trim())) {
      setError('Enter a valid GitHub URL (https://github.com/owner/repo)');
      return false;
    }
    setError('');
    return true;
  };

  const handleSubmit = () => {
    if (!validate(url)) return;
    onAnalyze(url.trim());
  };

  return (
    <div className="space-y-2">
      <div className="flex gap-2">
        <div className="relative flex-1">
          <GitBranch className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            value={url}
            onChange={(e) => {
              setUrl(e.target.value);
              if (error) setError('');
            }}
            placeholder="https://github.com/owner/repo"
            className="pl-9"
            onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
            disabled={isAnalyzing}
          />
        </div>
        <Button onClick={handleSubmit} disabled={isAnalyzing || !url.trim()}>
          {isAnalyzing ? (
            <>
              <Loader2 className="mr-2 h-4 w-4 animate-spin" />
              Analyzing...
            </>
          ) : (
            'Analyze'
          )}
        </Button>
      </div>
      {error && <p className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
