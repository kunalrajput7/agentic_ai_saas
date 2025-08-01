// components/TerminalOutput.tsx
'use client';

interface TerminalOutputProps {
  tool: string;
  input: unknown;
  output: unknown;
}

const TerminalOutput = ({ tool, input, output }: TerminalOutputProps) => {
  const formatOutput = (data: unknown) =>
    typeof data === "string" ? data : JSON.stringify(data, null, 2);

  return (
    <div className="bg-[#1e1e1e] text-white font-mono p-2 rounded-md my-2 overflow-x-auto whitespace-normal max-w-[600px]">
      <div className="flex items-center gap-1.5 border-b border-gray-700 pb-1">
        <span className="text-red-500">•</span>
        <span className="text-yellow-500">•</span>
        <span className="text-gray-500">•</span>
        <span className="text-gray-400 ml-1 text-sm">~/{tool}</span>
      </div>
      <div className="text-gray-400 mt-1">$ Input</div>
      <pre className="text-yellow-400 mt-0.5 whitespace-pre-wrap overflow-x-auto">
        {formatOutput(input)}
      </pre>
      <div className="text-gray-400 mt-2">$ Output</div>
      <pre className="text-green-400 mt-0.5 whitespace-pre-wrap overflow-x-auto">
        {formatOutput(output)}
      </pre>
    </div>
  );
};

export default TerminalOutput;
