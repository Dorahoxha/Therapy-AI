using Microsoft.AspNetCore.Localization;
using Microsoft.EntityFrameworkCore;
using System.Globalization;
using Backend_Net.Context;
using Backend_Net.Helper;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.IdentityModel.Tokens;
using System.Text;
using Microsoft.AspNetCore.Authentication.Cookies;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc.Authorization;
using Microsoft.Extensions.Options;
using System.Security.Claims;
using Backend_Net.Abstract;
using Backend_Net.Concrete;
using Backend_Net.Services.Interfaces;
using Backend_Net.Services.Implementations;
using Backend_Net.Hubs;
using Microsoft.AspNetCore.SignalR;
using System.IdentityModel.Tokens.Jwt;
using Microsoft.OpenApi;
using Backend_Net.Repositories;
using Backend_Net.Services.OpenAI;
using Backend_Net.Services.OpenAI.Chat;


var builder = WebApplication.CreateBuilder(args);

// Secrets are NOT stored in appsettings.json. Set them with user-secrets (development)
// or environment variables (Docker / production), e.g. Jwt__Key and OpenAI__ApiKey.
if ((builder.Configuration["Jwt:Key"]?.Length ?? 0) < 32)
    throw new InvalidOperationException(
        "Jwt:Key is missing or too short (min 32 chars). Set it with: " +
        "dotnet user-secrets set \"Jwt:Key\" \"<random 64+ char string>\"  " +
        "(or the environment variable Jwt__Key).");

// Add services to the container.


// ?? allow outside devices (phone) to reach API
builder.WebHost.UseUrls("http://0.0.0.0:5000");

builder.Services.AddControllers( options =>
{
    //Authorization policy / this works as a global filter , so don't need to add all controllers Authorize , but it can override by adding Authorize(Roles="Admin") in the specific controller , or better [AllowAnonymous] for accessing the login/register
    var policy = new AuthorizationPolicyBuilder().RequireAuthenticatedUser().Build();
    options.Filters.Add(new AuthorizeFilter(policy));
});





// Learn more about configuring Swagger/OpenAPI at https://aka.ms/aspnetcore/swashbuckle
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen(c =>
{
    c.SwaggerDoc("v1", new OpenApiInfo
    {
        Title = "Mental Health API",
        Version = "v1"
    });

    // 🔐 Add JWT Authentication
    var securityScheme = new OpenApiSecurityScheme
    {
        Name = "Authorization",
        Description = "Enter JWT token like: Bearer {token}",
        In = ParameterLocation.Header,
        Type = SecuritySchemeType.Http,
        Scheme = "bearer",
        BearerFormat = "JWT"
    };

    c.AddSecurityDefinition("Bearer", securityScheme);

    // 🔐 Apply JWT to all endpoints
    c.AddSecurityRequirement(document => new OpenApiSecurityRequirement
    {
        [new OpenApiSecuritySchemeReference("Bearer", document)] = new List<string>()
    });
});

//Dependencies added in start

builder.Services.AddScoped<IApplicationDbContext, ApplicationDbContext>();
builder.Services.AddScoped(typeof(IEntitiesRepository<>), typeof(EntitiesRepository<>));
builder.Services.AddScoped<IMessageRepository, MessageRepository>();
builder.Services.AddScoped<IChatSessionRepository, ChatSessionRepository>();
builder.Services.AddScoped<IChatGroupRepository, ChatGroupRepository>();
builder.Services.AddScoped<INotificationRepository, NotificationRepository>();
builder.Services.AddScoped<IPsychologistRepository, PsychologistRepository>();
builder.Services.AddScoped<IPatientRepository, PatientRepository>();
builder.Services.AddScoped<IAppointmentRepository, AppointmentRepository>();
builder.Services.AddScoped<INoteRepository, NoteRepository>();
builder.Services.AddScoped<IMoodTestRepository, MoodTestRepository>();
builder.Services.AddScoped<IMindfulnessRepository, MindfulnessRepository>();


builder.Services.AddScoped<IChatService, ChatService>();
builder.Services.AddScoped<IChatGroupService, ChatGroupService>();
builder.Services.AddScoped<INotificationService, NotificationService>();
builder.Services.AddScoped<IAppointmentService, AppointmentService>();
builder.Services.AddScoped<INoteService, NoteService>();
builder.Services.AddScoped<IMoodTestService, MoodTestService>();
builder.Services.AddScoped<IMindfulnessService, MindfulnessService>();
builder.Services.AddScoped<IDayPlanService, DayPlanService>();
builder.Services.AddScoped<IJournalService, JournalService>();
builder.Services.AddScoped<IMediaStorage, LocalMediaStorage>();
builder.Services.AddScoped<IPatientService, PatientService>();


builder.Services.AddTransient<IJwtService, JwtService>();

// AI Integration Chat 
builder.Services.AddHttpClient<IOpenAIChatService, OpenAIChatService>();
builder.Services.AddScoped<IAIChatService, AIChatService>();




builder.Services.AddDbContext<ApplicationDbContext>(options =>
    options.UseSqlServer(
        builder.Configuration.GetConnectionString("DefaultConnection"),
        sqlServerOptionsAction: sqlOptions =>
        {
            sqlOptions.EnableRetryOnFailure(
                maxRetryCount: 5,
                maxRetryDelay: TimeSpan.FromSeconds(30),
                errorNumbersToAdd: null);
        }));


builder.Services.AddCors(options =>
{
    options.AddDefaultPolicy(policy =>
    {
        policy
            .AllowAnyHeader()
            .AllowAnyMethod()
            .AllowAnyOrigin(); // For development only
    });
});


// Identity for clearance is kept in the helper folder 

builder.Services.AddCustomIdentity();


// Configure localization
builder.Services.Configure<RequestLocalizationOptions>(options =>
{
    var supportedCultures = new[]
    {
        new CultureInfo("en-GB"), // British English (dd/MM/yyyy format)
        new CultureInfo("sq-AL")

    };

    options.DefaultRequestCulture = new RequestCulture("en-GB");
    options.SupportedCultures = supportedCultures;
    options.SupportedUICultures = supportedCultures;
});

//SignalR
builder.Services.AddSignalR(options =>
{
    //options.ClientTimeoutInterval = TimeSpan.FromSeconds(60);  // breakpoints break signal
    options.ClientTimeoutInterval = TimeSpan.FromSeconds(180);
    options.KeepAliveInterval = TimeSpan.FromSeconds(30);
    options.HandshakeTimeout = TimeSpan.FromSeconds(15);
});

// For making the header of chat dynamic we need to pass the UserIDI
builder.Services.AddSingleton<IUserIdProvider, NameIdentifierUserIdProvider>();

//JWT
builder.Services.AddAuthentication(options => {
    options.DefaultAuthenticateScheme = JwtBearerDefaults.AuthenticationScheme;

    // If cookies , now is not needed since we use token
    //options.DefaultAuthenticateScheme = CookieAuthenticationDefaults.AuthenticationScheme;

    options.DefaultChallengeScheme = JwtBearerDefaults.AuthenticationScheme;
})
 .AddJwtBearer(options => {
     options.TokenValidationParameters = new TokenValidationParameters()
     {
         ValidateAudience = true,
         ValidAudience = builder.Configuration["Jwt:Audience"],
         ValidateIssuer = true,
         ValidIssuer = builder.Configuration["Jwt:Issuer"],
         ValidateLifetime = true,
         ValidateIssuerSigningKey = true,
         IssuerSigningKey = new SymmetricSecurityKey(System.Text.Encoding.UTF8.GetBytes(builder.Configuration["Jwt:Key"])),
         RoleClaimType = ClaimTypes.Role,
         NameClaimType = ClaimTypes.NameIdentifier, // for user identifier that will be used by hub to find presence of user in a chat .


         ClockSkew = TimeSpan.Zero // tokens expire EXACTLY when expired

     };
 // Allow JWT in WebSocket query string for SignalR
 options.Events = new JwtBearerEvents
 {
     OnMessageReceived = context =>
      {
         var accessToken = context.Request.Query["access_token"];
         var path = context.HttpContext.Request.Path;

         if (!string.IsNullOrEmpty(accessToken) &&
             path.StartsWithSegments("/chatHub"))
         {
             context.Token = accessToken;
         }

         return Task.CompletedTask;
     },

     // Debug: Token received but invalid
     OnAuthenticationFailed = context =>
     {
         Console.WriteLine("❌ JWT Authentication Failed:");
         Console.WriteLine(context.Exception?.Message);
         return Task.CompletedTask;
     },

     // Debug: Token validated successfully
     OnTokenValidated = context =>
     {
         Console.WriteLine("✅ JWT Validated for user");
         var sub = context.Principal?.FindFirst(JwtRegisteredClaimNames.Sub)?.Value;
         Console.WriteLine($"UserId (sub): {sub}");
         return Task.CompletedTask;
     }
    
 };});

builder.Services.AddAuthorization(options => {
    options.AddPolicy("Admin", policy => policy.RequireRole("Admin"));
    options.AddPolicy("Psychologist", policy => policy.RequireRole("Psychologist"));
    options.AddPolicy("Patient", policy => policy.RequireRole("Patient"));
});



var app = builder.Build();

// Docker / fresh setups: apply the migrations at start-up (Database__MigrateOnStartup=true)
if (app.Configuration.GetValue<bool>("Database:MigrateOnStartup"))
{
    using var scope = app.Services.CreateScope();
    await scope.ServiceProvider.GetRequiredService<ApplicationDbContext>().Database.MigrateAsync();
}

// Default data (only creates something when the table is empty)
await Backend_Net.Seed.MoodTestSeeder.SeedAsync(app.Services);

// Demo accounts for trying the app (Seed__DemoData=true, only when there are no users yet)
await Backend_Net.Seed.DemoDataSeeder.SeedAsync(app.Services, app.Configuration);

//app.UseHttpsRedirection();  this should be uncommented for production , but (Expo Go) cannot connect to HTTPS localhost/self-signed certificate so
//Axios on mobile will refuse self-signed HTTPS
app.UseStaticFiles();

// Configure the HTTP request pipeline.
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

//app.UseHttpsRedirection();
app.UseRouting();
app.UseCors();
app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();
//app.MapHub<ChatHub>("/chatHub");
app.MapHub<ChatHub>("/chatHub").RequireAuthorization();


app.Run();
