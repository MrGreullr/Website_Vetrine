using App.Application.Interfaces.Sequencing;
using App.Domain.Entities;
using App.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;

namespace App.Infrastructure.Services.Sequencing
{
    public class ServerSequenceService : ISequenceService
    {
        private readonly IDbContextFactory<ApplicationDbContext> _contextFactory;

        public ServerSequenceService(IDbContextFactory<ApplicationDbContext> contextFactory)
        {
            _contextFactory = contextFactory;
        }

        public async Task<string> GenerateNextIdAsync(string prefix, int year, int padding = 5)
        {
            // Using a fresh context for this specific operation
            using var context = await _contextFactory.CreateDbContextAsync();

            var strategy = context.Database.CreateExecutionStrategy();
            return await strategy.ExecuteAsync(async () =>
            {
                using var transaction = context.Database.IsRelational()
                    ? await context.Database.BeginTransactionAsync(System.Data.IsolationLevel.ReadCommitted)
                    : null;

                try
                {
                    DocumentSequence? sequence;
                    if (context.Database.IsSqlServer())
                    {
                        sequence = await context.DocumentSequences
                            .FromSqlInterpolated($"SELECT * FROM DocumentSequences WITH (UPDLOCK, HOLDLOCK) WHERE Prefix = {prefix} AND Year = {year}")
                            .FirstOrDefaultAsync();
                    }
                    else
                    {
                        sequence = await context.DocumentSequences
                            .FirstOrDefaultAsync(s => s.Prefix == prefix && s.Year == year);
                    }

                    if (sequence == null)
                    {
                        sequence = new DocumentSequence
                        {
                            Prefix = prefix,
                            Year = year,
                            CurrentSequence = 1
                        };
                        context.DocumentSequences.Add(sequence);
                    }
                    else
                    {
                        sequence.CurrentSequence++;
                    }

                    await context.SaveChangesAsync();
                    if (transaction != null) await transaction.CommitAsync();

                    return $"{prefix}-{year}-{sequence.CurrentSequence.ToString().PadLeft(padding, '0')}";
                }
                catch
                {
                    if (transaction != null) await transaction.RollbackAsync();
                    throw;
                }
            });
        }
    }
}
