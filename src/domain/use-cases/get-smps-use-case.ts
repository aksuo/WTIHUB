import { Smp } from '../entities/smp';
import { ISmpRepository } from '../repositories/i-smp-repository';

export interface GetSmpsInput {
  onlyOpen?: boolean;
}

export class GetSmpsUseCase {
  constructor(private readonly smpRepository: ISmpRepository) {}

  async execute(input?: GetSmpsInput): Promise<Smp[]> {
    if (input?.onlyOpen) {
      return this.smpRepository.findOpenOnly();
    }
    return this.smpRepository.findAll();
  }
}
