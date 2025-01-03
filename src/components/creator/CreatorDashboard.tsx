import React from 'react';
import { Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import { Template } from '../../types/template';

export default function CreatorDashboard() {
  const [templates, setTemplates] = React.useState<Template[]>([]);

  return (
    <div className="min-h-screen bg-black py-12 px-4">
      <div className="max-w-7xl mx-auto">
        <div className="flex items-center justify-between mb-8">
          <h1 className="text-4xl font-bold text-transparent bg-clip-text bg-gradient-to-r from-neon-pink to-neon-purple">
            Your Templates
          </h1>
          <Link
            to="/creator/new"
            className="group inline-flex items-center gap-2 bg-gradient-to-r from-neon-pink to-neon-purple px-6 py-3 rounded-full text-white font-medium hover:scale-105 transition-all duration-300 neon-border"
          >
            <Plus className="w-5 h-5" />
            New Template
          </Link>
        </div>

        {templates.length === 0 ? (
          <div className="bg-white/5 border border-white/10 rounded-3xl p-12 text-center backdrop-blur-xl">
            <div className="w-16 h-16 bg-gradient-to-br from-neon-pink to-neon-purple rounded-2xl flex items-center justify-center mx-auto mb-6">
              <Plus className="w-8 h-8 text-white" />
            </div>
            <h3 className="text-2xl font-semibold mb-2 text-white">Create your first template</h3>
            <p className="text-gray-400 mb-8">
              Upload a design and define editable areas for your customers
            </p>
            <Link
              to="/creator/new"
              className="inline-flex items-center gap-2 bg-white/10 px-6 py-3 rounded-full text-white font-medium hover:bg-white/20 transition-colors"
            >
              Get Started
              <Plus className="w-5 h-5" />
            </Link>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {templates.map((template) => (
              <TemplateCard key={template.id} template={template} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function TemplateCard({ template }: { template: Template }) {
  return (
    <div className="group relative bg-white/5 rounded-3xl border border-white/10 overflow-hidden hover:scale-105 transition-all duration-300">
      <div className="aspect-[4/3] relative">
        <img
          src={template.preview}
          alt={template.name}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 to-transparent" />
      </div>
      <div className="absolute bottom-0 left-0 right-0 p-6">
        <h3 className="text-xl font-semibold text-white mb-2">{template.name}</h3>
        <div className="flex items-center gap-4">
          <Link
            to={`/creator/edit/${template.id}`}
            className="flex-1 text-center bg-white/10 px-4 py-2 rounded-full text-white hover:bg-white/20 transition-colors"
          >
            Edit
          </Link>
          <Link
            to={`/creator/preview/${template.id}`}
            className="flex-1 text-center bg-neon-pink/80 px-4 py-2 rounded-full text-white hover:bg-neon-pink transition-colors"
          >
            Preview
          </Link>
        </div>
      </div>
    </div>
  );
}