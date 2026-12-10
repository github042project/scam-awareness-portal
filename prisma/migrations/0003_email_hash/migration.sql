-- Email sign-in: store only a keyed one-way hash of the work email, never the address.
ALTER TABLE "Employee" ADD COLUMN "emailHash" TEXT;
CREATE UNIQUE INDEX "Employee_emailHash_key" ON "Employee"("emailHash");
