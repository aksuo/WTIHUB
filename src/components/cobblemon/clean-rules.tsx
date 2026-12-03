import { Check, ShieldCheck } from 'lucide-react';
import type { WeekRule, AllowedCategory } from '@/domain/entities/cobblemon';

interface CleanRulesProps {
  rules: WeekRule[];
  allowedThings: AllowedCategory[];
}

export function CleanRules({ rules, allowedThings }: CleanRulesProps) {
  return (
    <section className="week-rules">
      <div className="week-rules__header">
        <div>
          <p>REGRAS DA LIGA</p>
          <h2>Jogue por estas regras</h2>
        </div>
        <ShieldCheck aria-hidden="true" />
      </div>

      <div className="week-rules__grid">
        {rules.map((rule, index) => (
          <article className="week-rule-card" key={`${rule.title}-${index}`}>
            <div className="week-rule-card__top">
              <span>{String(index + 1).padStart(2, '0')}</span>
              <span>{rule.category}</span>
            </div>
            <h3>{rule.title}</h3>
            <p>{rule.description}</p>
          </article>
        ))}
      </div>

      {allowedThings.length > 0 && (
        <div className="week-rules__unlocks">
          {allowedThings.map((category, index) => (
            <article className="week-unlock-card" key={`${category.category}-${index}`}>
              <h3><Check aria-hidden="true" /> {category.category}</h3>
              <ul>
                {category.items.map((item, itemIndex) => (
                  <li key={`${item}-${itemIndex}`}>{item}</li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      )}
    </section>
  );
}
