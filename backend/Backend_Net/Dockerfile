# ---------- build ----------
FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src
COPY Backend_Net.csproj ./
RUN dotnet restore Backend_Net.csproj
COPY . ./
RUN dotnet publish Backend_Net.csproj -c Release -o /app --no-restore

# ---------- run ----------
FROM mcr.microsoft.com/dotnet/aspnet:10.0
WORKDIR /app
COPY --from=build /app ./
# uploaded exercise media lives here (a volume in docker-compose)
RUN mkdir -p /app/wwwroot/uploads
EXPOSE 5000
ENTRYPOINT ["dotnet", "Backend_Net.dll"]
