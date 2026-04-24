#include "Bureaucrat.hpp"
#include "ShrubberyCreationForm.hpp"
#include "RobotomyRequestForm.hpp"
#include "PresidentialPardonForm.hpp"
#include "Intern.hpp"
#include <iostream>
#include <string>
#include <cstdlib>

void printSeparator() {
    std::cout << "\n========================================\n\n";
}

int main() {
    std::string bName, fTarget;
    int bGrade, formChoice;
    char modifyGrade;

    try {
        printSeparator();
        std::cout << "=== CREAZIONE BUREAUCRATE ===" << std::endl;
        std::cout << "Nome: ";
        std::getline(std::cin, bName);
        std::cout << "Grado (1-150): ";
        std::cin >> bGrade;
        std::cin.ignore();

        Bureaucrat b(bName, bGrade);
        std::cout << "\nBurocrate creato: " << b << std::endl;

        printSeparator();
        std::cout << "=== SELEZIONA TIPO FORM ===" << std::endl;
        std::cout << "1. Shrubbery Creation (Firma:145, Esec:137)\n";
        std::cout << "2. Robotomy Request (Firma:72, Esec:45)\n";
        std::cout << "3. Presidential Pardon (Firma:25, Esec:5)\n";
        std::cout << "Scelta: ";
        std::cin >> formChoice;
        std::cin.ignore();

        AForm* form = NULL;
        Intern intern;
        std::string formName;

        switch(formChoice) {
            case 1:
                formName = "shrubbery creation";
                break;
            case 2:
                formName = "robotomy request";
                break;
            case 3:
                formName = "presidential pardon";
                break;
            default:
                throw std::runtime_error("Scelta non valida!");
        }

        printSeparator();
        std::cout << "=== PARAMETRI FORM ===" << std::endl;
        std::cout << "Target: ";
        std::getline(std::cin, fTarget);

        form = intern.makeForm(formName, fTarget);
        if(!form) throw std::runtime_error("Creazione form fallita!");
        std::cout << "\nForm creato: " << *form << std::endl;

        printSeparator();
        std::cout << "=== MODIFICA GRADO BUREAUCRATE ===" << std::endl;
        std::cout << "Attuale grado: " << b.getGrade() << std::endl;
        std::cout << "Modificare? (s/n): ";
        std::cin >> modifyGrade;
        std::cin.ignore();

        if(tolower(modifyGrade) == 's') {
            char operation;
            std::cout << "[I]ncremento o [D]ecremento? ";
            std::cin >> operation;
            std::cin.ignore();

            try {
                if(toupper(operation) == 'I') {
                    b.incrementGrade();
                    std::cout << "Nuovo grado: " << b.getGrade() << std::endl;
                }
                else if(toupper(operation) == 'D') {
                    b.decrementGrade();
                    std::cout << "Nuovo grado: " << b.getGrade() << std::endl;
                }
            }
            catch(const std::exception& e) {
                std::cout << "Errore modifica: " << e.what() << std::endl;
            }
        }

        printSeparator();
        try {
            std::cout << "=== TENTATIVO FIRMA ===" << std::endl;
            b.signForm(*form);
            std::cout << "\nStato form: " << *form << std::endl;
            
            std::cout << "\n=== TENTATIVO ESECUZIONE ===" << std::endl;
            b.executeForm(*form);
        }
        catch(const std::exception& e) {
            std::cout << "Errore: " << e.what() << std::endl;
        }

        delete form;
    }
    catch(const std::exception& e) {
        std::cout << "\n!!! ERRORE CRITICO !!!\nMotivo: " << e.what() << std::endl;
    }

    return 0;
}