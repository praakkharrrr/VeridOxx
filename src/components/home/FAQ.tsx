import { FAQS } from '../../lib/data';
import { Accordion } from '../Accordion';
import { ButtonLink, Container, Reveal, SectionHeading } from '../ui';

export function FAQ() {
  return (
    <section id="faq" className="relative scroll-mt-[68px] bg-cream-50 pb-24 pt-4 sm:pb-28 lg:pb-32">
      <Container>
        <div className="grid gap-10 lg:grid-cols-[0.85fr_1.15fr] lg:gap-16">
          <Reveal>
            <SectionHeading
              eyebrow="FAQ"
              title={
                <>
                  Everything you need <span className="italic text-gold-600">to know</span>
                </>
              }
              subtitle="Quick answers to the questions we hear most often."
            />
            <div className="mt-8 rounded-[24px] border border-ink-900/10 bg-white p-6 shadow-card">
              <p className="text-base font-extrabold text-ink-900">Still have questions?</p>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-900/60">
                Our team is here to help. Reach out and we&apos;ll get back to you within 24 hours.
              </p>
              <ButtonLink href="mailto:info@eleccio.in" variant="dark" size="sm" className="mt-4" withArrow>
                Contact us
              </ButtonLink>
            </div>
          </Reveal>

          <Reveal delay={0.1}>
            <Accordion items={FAQS} />
          </Reveal>
        </div>
      </Container>
    </section>
  );
}
